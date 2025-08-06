package monitoring

import (
	"context"
	"runtime"
	"sync"
	"time"

	"multi-currency-accounting/internal/utils"
)

// Metric metrics interface
type Metric interface {
	Name() string
	Value() interface{}
	Labels() map[string]string
	Timestamp() time.Time
}

// Counter counter metric
type Counter struct {
	name      string
	value     int64
	labels    map[string]string
	timestamp time.Time
	mutex     sync.RWMutex
}

// NewCounter create counter
func NewCounter(name string, labels map[string]string) *Counter {
	return &Counter{
		name:      name,
		labels:    labels,
		timestamp: time.Now(),
	}
}

func (c *Counter) Name() string              { return c.name }
func (c *Counter) Labels() map[string]string { return c.labels }
func (c *Counter) Timestamp() time.Time      { return c.timestamp }

func (c *Counter) Value() interface{} {
	c.mutex.RLock()
	defer c.mutex.RUnlock()
	return c.value
}

func (c *Counter) Inc() {
	c.mutex.Lock()
	defer c.mutex.Unlock()
	c.value++
	c.timestamp = time.Now()
}

func (c *Counter) Add(delta int64) {
	c.mutex.Lock()
	defer c.mutex.Unlock()
	c.value += delta
	c.timestamp = time.Now()
}

// Gauge gauge metric
type Gauge struct {
	name      string
	value     float64
	labels    map[string]string
	timestamp time.Time
	mutex     sync.RWMutex
}

// NewGauge create gauge
func NewGauge(name string, labels map[string]string) *Gauge {
	return &Gauge{
		name:      name,
		labels:    labels,
		timestamp: time.Now(),
	}
}

func (g *Gauge) Name() string              { return g.name }
func (g *Gauge) Labels() map[string]string { return g.labels }
func (g *Gauge) Timestamp() time.Time      { return g.timestamp }

func (g *Gauge) Value() interface{} {
	g.mutex.RLock()
	defer g.mutex.RUnlock()
	return g.value
}

func (g *Gauge) Set(value float64) {
	g.mutex.Lock()
	defer g.mutex.Unlock()
	g.value = value
	g.timestamp = time.Now()
}

func (g *Gauge) Inc() {
	g.mutex.Lock()
	defer g.mutex.Unlock()
	g.value++
	g.timestamp = time.Now()
}

func (g *Gauge) Dec() {
	g.mutex.Lock()
	defer g.mutex.Unlock()
	g.value--
	g.timestamp = time.Now()
}

func (g *Gauge) Add(delta float64) {
	g.mutex.Lock()
	defer g.mutex.Unlock()
	g.value += delta
	g.timestamp = time.Now()
}

// Histogram histogram metric
type Histogram struct {
	name      string
	buckets   []float64
	counts    []int64
	sum       float64
	count     int64
	labels    map[string]string
	timestamp time.Time
	mutex     sync.RWMutex
}

// NewHistogram create histogram
func NewHistogram(name string, buckets []float64, labels map[string]string) *Histogram {
	return &Histogram{
		name:      name,
		buckets:   buckets,
		counts:    make([]int64, len(buckets)+1),
		labels:    labels,
		timestamp: time.Now(),
	}
}

func (h *Histogram) Name() string              { return h.name }
func (h *Histogram) Labels() map[string]string { return h.labels }
func (h *Histogram) Timestamp() time.Time      { return h.timestamp }

func (h *Histogram) Value() interface{} {
	h.mutex.RLock()
	defer h.mutex.RUnlock()

	return map[string]interface{}{
		"buckets": h.buckets,
		"counts":  h.counts,
		"sum":     h.sum,
		"count":   h.count,
	}
}

func (h *Histogram) Observe(value float64) {
	h.mutex.Lock()
	defer h.mutex.Unlock()

	h.sum += value
	h.count++

	// Find corresponding bucket
	for i, bucket := range h.buckets {
		if value <= bucket {
			h.counts[i]++
			break
		}
	}
	// If exceeds all buckets, put in last bucket
	if value > h.buckets[len(h.buckets)-1] {
		h.counts[len(h.counts)-1]++
	}

	h.timestamp = time.Now()
}

// MetricsRegistry metrics registry
type MetricsRegistry struct {
	metrics map[string]Metric
	mutex   sync.RWMutex
	logger  utils.Logger
}

// NewMetricsRegistry create metrics registry
func NewMetricsRegistry(logger utils.Logger) *MetricsRegistry {
	return &MetricsRegistry{
		metrics: make(map[string]Metric),
		logger:  logger,
	}
}

// Register register metric
func (r *MetricsRegistry) Register(metric Metric) {
	r.mutex.Lock()
	defer r.mutex.Unlock()

	r.metrics[metric.Name()] = metric
	r.logger.Debug("Metric registered", map[string]interface{}{
		"name":   metric.Name(),
		"labels": metric.Labels(),
	})
}

// Get get metric
func (r *MetricsRegistry) Get(name string) Metric {
	r.mutex.RLock()
	defer r.mutex.RUnlock()

	return r.metrics[name]
}

// GetAll get all metrics
func (r *MetricsRegistry) GetAll() map[string]Metric {
	r.mutex.RLock()
	defer r.mutex.RUnlock()

	result := make(map[string]Metric)
	for name, metric := range r.metrics {
		result[name] = metric
	}

	return result
}

// PerformanceMonitor performance monitor
type PerformanceMonitor struct {
	registry *MetricsRegistry
	logger   utils.Logger

	// System metrics
	cpuUsage    *Gauge
	memoryUsage *Gauge
	goroutines  *Gauge

	// HTTP metrics
	httpRequests *Counter
	httpDuration *Histogram
	httpErrors   *Counter

	// Database metrics
	dbConnections *Gauge
	dbQueries     *Counter
	dbDuration    *Histogram
	dbErrors      *Counter

	// Cache metrics
	cacheHits   *Counter
	cacheMisses *Counter
	cacheSize   *Gauge
}

// NewPerformanceMonitor create performance monitor
func NewPerformanceMonitor(logger utils.Logger) *PerformanceMonitor {
	registry := NewMetricsRegistry(logger)

	pm := &PerformanceMonitor{
		registry: registry,
		logger:   logger,
	}

	pm.initMetrics()
	pm.startSystemMetricsCollection()

	return pm
}

// initMetrics initialize metrics
func (pm *PerformanceMonitor) initMetrics() {
	// System metrics
	pm.cpuUsage = NewGauge("system_cpu_usage", map[string]string{"type": "percentage"})
	pm.memoryUsage = NewGauge("system_memory_usage", map[string]string{"type": "bytes"})
	pm.goroutines = NewGauge("system_goroutines", map[string]string{"type": "count"})

	// HTTP metrics
	pm.httpRequests = NewCounter("http_requests_total", map[string]string{})
	pm.httpDuration = NewHistogram("http_request_duration_seconds",
		[]float64{0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10},
		map[string]string{})
	pm.httpErrors = NewCounter("http_errors_total", map[string]string{})

	// Database metrics
	pm.dbConnections = NewGauge("db_connections", map[string]string{"type": "active"})
	pm.dbQueries = NewCounter("db_queries_total", map[string]string{})
	pm.dbDuration = NewHistogram("db_query_duration_seconds",
		[]float64{0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5},
		map[string]string{})
	pm.dbErrors = NewCounter("db_errors_total", map[string]string{})

	// Cache metrics
	pm.cacheHits = NewCounter("cache_hits_total", map[string]string{})
	pm.cacheMisses = NewCounter("cache_misses_total", map[string]string{})
	pm.cacheSize = NewGauge("cache_size", map[string]string{"type": "entries"})

	// Register all metrics
	pm.registry.Register(pm.cpuUsage)
	pm.registry.Register(pm.memoryUsage)
	pm.registry.Register(pm.goroutines)
	pm.registry.Register(pm.httpRequests)
	pm.registry.Register(pm.httpDuration)
	pm.registry.Register(pm.httpErrors)
	pm.registry.Register(pm.dbConnections)
	pm.registry.Register(pm.dbQueries)
	pm.registry.Register(pm.dbDuration)
	pm.registry.Register(pm.dbErrors)
	pm.registry.Register(pm.cacheHits)
	pm.registry.Register(pm.cacheMisses)
	pm.registry.Register(pm.cacheSize)
}

// startSystemMetricsCollection
func (pm *PerformanceMonitor) startSystemMetricsCollection() {
	go func() {
		ticker := time.NewTicker(30 * time.Second)
		defer ticker.Stop()

		for range ticker.C {
			pm.collectSystemMetrics()
		}
	}()
}

// collectSystemMetrics
func (pm *PerformanceMonitor) collectSystemMetrics() {
	// Memory usage
	var m runtime.MemStats
	runtime.ReadMemStats(&m)
	pm.memoryUsage.Set(float64(m.Alloc))

	// Goroutine number
	pm.goroutines.Set(float64(runtime.NumGoroutine()))

	pm.logger.Debug("System metrics collected", map[string]interface{}{
		"memory_usage": m.Alloc,
		"goroutines":   runtime.NumGoroutine(),
	})
}

// RecordHTTPRequest
func (pm *PerformanceMonitor) RecordHTTPRequest(duration time.Duration, statusCode int) {
	pm.httpRequests.Inc()
	pm.httpDuration.Observe(duration.Seconds())

	if statusCode >= 400 {
		pm.httpErrors.Inc()
	}
}

// RecordDBQuery
func (pm *PerformanceMonitor) RecordDBQuery(duration time.Duration, err error) {
	pm.dbQueries.Inc()
	pm.dbDuration.Observe(duration.Seconds())

	if err != nil {
		pm.dbErrors.Inc()
	}
}

// RecordCacheHit
func (pm *PerformanceMonitor) RecordCacheHit() {
	pm.cacheHits.Inc()
}

// RecordCacheMiss
func (pm *PerformanceMonitor) RecordCacheMiss() {
	pm.cacheMisses.Inc()
}

// UpdateCacheSize
func (pm *PerformanceMonitor) UpdateCacheSize(size int) {
	pm.cacheSize.Set(float64(size))
}

// UpdateDBConnections
func (pm *PerformanceMonitor) UpdateDBConnections(count int) {
	pm.dbConnections.Set(float64(count))
}

// GetMetrics
func (pm *PerformanceMonitor) GetMetrics() map[string]interface{} {
	metrics := pm.registry.GetAll()
	result := make(map[string]interface{})

	for name, metric := range metrics {
		result[name] = map[string]interface{}{
			"value":     metric.Value(),
			"labels":    metric.Labels(),
			"timestamp": metric.Timestamp(),
		}
	}

	return result
}

// Timer
type Timer struct {
	startTime time.Time
	name      string
	labels    map[string]string
	monitor   *PerformanceMonitor
}

// NewTimer
func (pm *PerformanceMonitor) NewTimer(name string, labels map[string]string) *Timer {
	return &Timer{
		startTime: time.Now(),
		name:      name,
		labels:    labels,
		monitor:   pm,
	}
}

// Stop Timer
func (t *Timer) Stop() time.Duration {
	duration := time.Since(t.startTime)

	switch t.name {
	case "http_request":
		t.monitor.httpDuration.Observe(duration.Seconds())
	case "db_query":
		t.monitor.dbDuration.Observe(duration.Seconds())
	}

	return duration
}

var globalPerformanceMonitor *PerformanceMonitor

// InitPerformanceMonitor
func InitPerformanceMonitor(logger utils.Logger) {
	globalPerformanceMonitor = NewPerformanceMonitor(logger)
}

// GetPerformanceMonitor
func GetPerformanceMonitor() *PerformanceMonitor {
	return globalPerformanceMonitor
}

func RecordHTTPRequest(duration time.Duration, statusCode int) {
	if globalPerformanceMonitor != nil {
		globalPerformanceMonitor.RecordHTTPRequest(duration, statusCode)
	}
}

func RecordDBQuery(duration time.Duration, err error) {
	if globalPerformanceMonitor != nil {
		globalPerformanceMonitor.RecordDBQuery(duration, err)
	}
}

func RecordCacheHit() {
	if globalPerformanceMonitor != nil {
		globalPerformanceMonitor.RecordCacheHit()
	}
}

func RecordCacheMiss() {
	if globalPerformanceMonitor != nil {
		globalPerformanceMonitor.RecordCacheMiss()
	}
}

func NewTimer(name string, labels map[string]string) *Timer {
	if globalPerformanceMonitor != nil {
		return globalPerformanceMonitor.NewTimer(name, labels)
	}
	return &Timer{startTime: time.Now()}
}

// MiddlewareTimer
func MiddlewareTimer() func(c context.Context, next func()) {
	return func(c context.Context, next func()) {
		timer := NewTimer("http_request", nil)
		defer timer.Stop()
		next()
	}
}
