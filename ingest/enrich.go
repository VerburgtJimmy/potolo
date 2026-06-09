package main

import (
	"log"
	"net"
	"net/url"

	"github.com/mileusna/useragent"
	"github.com/oschwald/geoip2-golang"
)

// Enricher derives country (from IP) and device class (from UA). The IP and raw
// User-Agent are used transiently here and NEVER stored (ADR-0001 / ADR-0005).
type Enricher struct {
	geo *geoip2.Reader
}

// NewEnricher opens the MaxMind GeoLite2 DB if available. If the path is unset or
// the file is missing, country lookup is simply disabled (returns "").
func NewEnricher(geoPath string) *Enricher {
	e := &Enricher{}
	if geoPath == "" {
		log.Println("enrich: MAXMIND_DB_PATH unset — country lookup disabled")
		return e
	}
	db, err := geoip2.Open(geoPath)
	if err != nil {
		log.Printf("enrich: could not open GeoLite2 DB at %s (%v) — country lookup disabled", geoPath, err)
		return e
	}
	e.geo = db
	log.Printf("enrich: GeoLite2 DB loaded from %s", geoPath)
	return e
}

func (e *Enricher) Close() {
	if e.geo != nil {
		_ = e.geo.Close()
	}
}

// Country returns the 2-letter ISO code, or "" if unknown / DB unavailable.
func (e *Enricher) Country(ip string) string {
	if e.geo == nil {
		return ""
	}
	parsed := net.ParseIP(ip)
	if parsed == nil {
		return ""
	}
	rec, err := e.geo.Country(parsed)
	if err != nil {
		return ""
	}
	return rec.Country.IsoCode
}

type device struct{ Browser, OS, Device string }

func (e *Enricher) Device(ua string) device {
	p := useragent.Parse(ua)
	return device{Browser: p.Name, OS: p.OS, Device: deviceClass(p)}
}

func deviceClass(p useragent.UserAgent) string {
	switch {
	case p.Bot:
		return "Bot"
	case p.Tablet:
		return "Tablet"
	case p.Mobile:
		return "Mobile"
	case p.Desktop:
		return "Desktop"
	default:
		return ""
	}
}

// IsBot filters obvious non-humans before counting.
func (e *Enricher) IsBot(ua string) bool {
	if ua == "" {
		return true
	}
	return useragent.Parse(ua).Bot
}

// parseUTM is stateless (URL parsing only).
type utm struct{ Source, Medium, Campaign string }

func parseUTM(u *url.URL) utm {
	q := u.Query()
	return utm{
		Source:   q.Get("utm_source"),
		Medium:   q.Get("utm_medium"),
		Campaign: q.Get("utm_campaign"),
	}
}
