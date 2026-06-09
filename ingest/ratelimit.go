package main

import (
	"sync"
	"time"
)

// ipLimiter is a per-IP token bucket (stdlib only). Each IP refills at `rate`
// tokens/sec up to `burst`; allow() consumes one. It sheds floods so a single
// source can't inflate a customer's event count (and bill). Defaults are generous
// so legitimate shared/NAT'd IPs are unaffected — tune via INGEST_RATE/BURST.
// Idle buckets are swept so memory stays bounded. Safe for concurrent use.
type ipLimiter struct {
	mu      sync.Mutex
	buckets map[string]*tokenBucket
	rate    float64
	burst   float64
}

type tokenBucket struct {
	tokens float64
	last   time.Time
}

func newIPLimiter(rate, burst float64) *ipLimiter {
	l := &ipLimiter{buckets: make(map[string]*tokenBucket), rate: rate, burst: burst}
	go l.sweepLoop()
	return l
}

func (l *ipLimiter) allow(ip string) bool {
	now := time.Now()
	l.mu.Lock()
	defer l.mu.Unlock()

	b := l.buckets[ip]
	if b == nil {
		l.buckets[ip] = &tokenBucket{tokens: l.burst - 1, last: now}
		return true
	}
	b.tokens += now.Sub(b.last).Seconds() * l.rate
	if b.tokens > l.burst {
		b.tokens = l.burst
	}
	b.last = now
	if b.tokens < 1 {
		return false
	}
	b.tokens--
	return true
}

// sweepLoop drops buckets that have fully refilled and gone idle (>10m), bounding
// memory. Runs for the process lifetime.
func (l *ipLimiter) sweepLoop() {
	t := time.NewTicker(5 * time.Minute)
	defer t.Stop()
	for range t.C {
		now := time.Now()
		l.mu.Lock()
		for ip, b := range l.buckets {
			if b.tokens+now.Sub(b.last).Seconds()*l.rate >= l.burst && now.Sub(b.last) > 10*time.Minute {
				delete(l.buckets, ip)
			}
		}
		l.mu.Unlock()
	}
}
