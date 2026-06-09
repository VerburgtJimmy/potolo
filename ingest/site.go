package main

import (
	"context"
	"sync"

	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
)

// SiteResolver maps a domain to its Site id, cached in memory. Unknown domains
// are simply not counted (we don't reveal which sites exist).
type SiteResolver struct {
	pool  *pgxpool.Pool
	cache sync.Map // domain -> pgtype.UUID
}

func NewSiteResolver(pool *pgxpool.Pool) *SiteResolver {
	return &SiteResolver{pool: pool}
}

func (r *SiteResolver) Resolve(ctx context.Context, domain string) (pgtype.UUID, bool) {
	if v, ok := r.cache.Load(domain); ok {
		return v.(pgtype.UUID), true
	}
	var id pgtype.UUID
	err := r.pool.QueryRow(ctx, "SELECT id FROM sites WHERE domain = $1", domain).Scan(&id)
	if err != nil {
		return pgtype.UUID{}, false
	}
	r.cache.Store(domain, id)
	return id, true
}
