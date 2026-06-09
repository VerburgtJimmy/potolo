package main

import (
	"context"
	"crypto/rand"
	"sync"
	"time"
)

// DailySalt is a server-side secret mixed into the visitor hash. It rotates on an
// interval and the old value is discarded, so a visitor cannot be linked across
// days or reversed to a person (ADR-0001). It is never persisted or exposed.
type DailySalt struct {
	mu      sync.RWMutex
	current []byte
}

func NewDailySalt() *DailySalt {
	s := &DailySalt{}
	s.rotate()
	return s
}

func (s *DailySalt) rotate() {
	buf := make([]byte, 32)
	if _, err := rand.Read(buf); err != nil {
		panic("salt: cannot read random: " + err.Error())
	}
	s.mu.Lock()
	s.current = buf
	s.mu.Unlock()
}

func (s *DailySalt) Current() []byte {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return s.current
}

// Run rotates the salt every `every` until ctx is cancelled.
// TODO: also keep the previous salt briefly to avoid a tiny under-count at the
// rotation boundary (Plausible keeps current+previous).
func (s *DailySalt) Run(ctx context.Context, every time.Duration) {
	t := time.NewTicker(every)
	defer t.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-t.C:
			s.rotate()
		}
	}
}
