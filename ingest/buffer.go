package main

import (
	"context"
	"log"
	"sync/atomic"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Event struct {
	SiteID       pgtype.UUID
	VisitorHash  string
	EventType    string
	Value        *float64
	Pathname     string
	ReferrerHost string
	Country      string
	Browser      string
	OS           string
	Device       string
	UTMSource    string
	UTMMedium    string
	UTMCampaign  string
}

// Buffer collects events in memory and flushes them to Postgres in batches via
// COPY (ADR-0003). On shutdown it drains and flushes; a hard crash loses at most
// one in-flight batch — accepted, analytics is approximate.
type Buffer struct {
	pool       *pgxpool.Pool
	in         chan Event
	done       chan struct{}
	maxBatch   int
	flushEvery time.Duration
	dropped    atomic.Uint64
}

func NewBuffer(pool *pgxpool.Pool) *Buffer {
	return &Buffer{
		pool:       pool,
		in:         make(chan Event, 16384),
		done:       make(chan struct{}),
		maxBatch:   1000,
		flushEvery: 250 * time.Millisecond,
	}
}

// Add is non-blocking: if the buffer is full we drop (and count) rather than
// block the request path.
func (b *Buffer) Add(e Event) {
	select {
	case b.in <- e:
	default:
		b.dropped.Add(1)
	}
}

// Done is closed once Run has drained and flushed after ctx cancellation.
func (b *Buffer) Done() <-chan struct{} { return b.done }

func (b *Buffer) Run(ctx context.Context) {
	t := time.NewTicker(b.flushEvery)
	defer t.Stop()
	batch := make([]Event, 0, b.maxBatch)

	flush := func() {
		if len(batch) == 0 {
			return
		}
		if err := b.copy(context.Background(), batch); err != nil {
			log.Printf("flush error (%d events lost): %v", len(batch), err)
		}
		batch = batch[:0]
	}

	for {
		select {
		case e := <-b.in:
			batch = append(batch, e)
			if len(batch) >= b.maxBatch {
				flush()
			}
		case <-t.C:
			flush()
		case <-ctx.Done():
			// drain whatever is queued, then final flush
			for {
				select {
				case e := <-b.in:
					batch = append(batch, e)
					if len(batch) >= b.maxBatch {
						flush()
					}
				default:
					flush()
					if d := b.dropped.Load(); d > 0 {
						log.Printf("dropped %d events under load over lifetime", d)
					}
					close(b.done)
					return
				}
			}
		}
	}
}

func (b *Buffer) copy(ctx context.Context, batch []Event) error {
	rows := make([][]any, len(batch))
	for i, e := range batch {
		rows[i] = []any{
			e.SiteID, e.VisitorHash, e.Pathname, e.ReferrerHost,
			e.Country, e.Browser, e.OS, e.Device,
			e.UTMSource, e.UTMMedium, e.UTMCampaign,
			e.EventType, e.Value,
		}
	}
	_, err := b.pool.CopyFrom(
		ctx,
		pgx.Identifier{"events_raw"},
		[]string{
			"site_id", "visitor_hash", "pathname", "referrer_host",
			"country", "browser", "os", "device",
			"utm_source", "utm_medium", "utm_campaign",
			"event_type", "value",
		},
		pgx.CopyFromRows(rows),
	)
	return err
}
