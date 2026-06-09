package main

import (
	"crypto/sha256"
	"encoding/hex"
)

// VisitorHash = sha256(salt + ip + ua + site). Not reversible; rotates with the
// daily salt. The NUL separators stop field-boundary collisions.
func VisitorHash(salt []byte, ip, ua, site string) string {
	h := sha256.New()
	h.Write(salt)
	h.Write([]byte(ip))
	h.Write([]byte{0})
	h.Write([]byte(ua))
	h.Write([]byte{0})
	h.Write([]byte(site))
	return hex.EncodeToString(h.Sum(nil))
}
