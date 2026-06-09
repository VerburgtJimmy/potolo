package main

import (
	"encoding/json"
	"math"
	"net"
	"net/http"
	"net/url"
	"strings"
)

type eventPayload struct {
	Domain   string   `json:"domain"`   // the Site
	URL      string   `json:"url"`      // full page URL
	Referrer string   `json:"referrer"` // document.referrer
	Type     string   `json:"e"`        // "" / "pageview", or a Web Vital: "lcp"|"cls"|"inp"
	Value    *float64 `json:"v"`        // metric value (ms, or unitless CLS); nil for pageviews
}

type Server struct {
	cfg      Config
	salt     *DailySalt
	buffer   *Buffer
	resolver *SiteResolver
	enricher *Enricher
	limiter  *ipLimiter
}

func (s *Server) handleEvent(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*") // public endpoint, hit from any site

	if r.Method == http.MethodOptions {
		w.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		w.WriteHeader(http.StatusNoContent)
		return
	}
	if r.Method != http.MethodPost {
		w.WriteHeader(http.StatusMethodNotAllowed)
		return
	}

	// Per-IP rate limit: shed floods so one source can't inflate a site's event
	// count (and bill). ip is reused below for the visitor hash.
	ip := clientIP(r, s.cfg.TrustProxy)
	if !s.limiter.allow(ip) {
		w.WriteHeader(http.StatusTooManyRequests)
		return
	}

	// Honor browser privacy signals by default (don't count these visitors).
	if r.Header.Get("DNT") == "1" || r.Header.Get("Sec-GPC") == "1" {
		w.WriteHeader(http.StatusAccepted)
		return
	}

	var p eventPayload
	dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4<<10))
	if err := dec.Decode(&p); err != nil || p.Domain == "" || p.URL == "" {
		w.WriteHeader(http.StatusBadRequest)
		return
	}

	// Event type: pageview (default) or a Web Vital, which must carry a finite value.
	eventType := p.Type
	if eventType == "" {
		eventType = "pageview"
	}
	var value *float64
	switch eventType {
	case "pageview":
		// value stays nil
	case "lcp", "cls", "inp":
		if p.Value == nil || math.IsNaN(*p.Value) || math.IsInf(*p.Value, 0) || *p.Value < 0 {
			w.WriteHeader(http.StatusBadRequest)
			return
		}
		value = p.Value
	default:
		w.WriteHeader(http.StatusBadRequest) // unknown event type
		return
	}

	ua := r.UserAgent()
	if s.enricher.IsBot(ua) {
		w.WriteHeader(http.StatusAccepted) // silently ignore bots
		return
	}

	u, err := url.Parse(p.URL)
	if err != nil {
		w.WriteHeader(http.StatusBadRequest)
		return
	}

	siteID, ok := s.resolver.Resolve(r.Context(), p.Domain)
	if !ok {
		w.WriteHeader(http.StatusAccepted) // unknown site: don't leak existence
		return
	}

	dev := s.enricher.Device(ua)
	u2 := parseUTM(u)

	s.buffer.Add(Event{
		SiteID:       siteID,
		VisitorHash:  VisitorHash(s.salt.Current(), ip, ua, p.Domain),
		EventType:    eventType,
		Value:        value,
		Pathname:     u.Path,
		ReferrerHost: referrerHost(p.Referrer),
		Country:      s.enricher.Country(ip),
		Browser:      dev.Browser,
		OS:           dev.OS,
		Device:       dev.Device,
		UTMSource:    u2.Source,
		UTMMedium:    u2.Medium,
		UTMCampaign:  u2.Campaign,
	})

	w.WriteHeader(http.StatusAccepted)
}

func clientIP(r *http.Request, trustProxy bool) string {
	if trustProxy {
		if xff := r.Header.Get("X-Forwarded-For"); xff != "" {
			return strings.TrimSpace(strings.Split(xff, ",")[0])
		}
	}
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}

func referrerHost(ref string) string {
	if ref == "" {
		return ""
	}
	u, err := url.Parse(ref)
	if err != nil {
		return ""
	}
	return u.Host
}
