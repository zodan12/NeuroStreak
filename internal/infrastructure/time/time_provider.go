package timeinfra

import (
    "time"
)

// RealTimeProvider реализует порт TimeProvider
type RealTimeProvider struct{}

func (r *RealTimeProvider) NowUTC() time.Time {
    return time.Now().UTC()
}

