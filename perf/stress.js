import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL, chatPayload, JSON_HEADERS } from './config.js';

// Phase 8 profile: Stress — ramp until errors appear.
// No hard http_req_failed threshold here: the goal is to observe and record
// where the system starts breaking, not to pass/fail at a fixed rate.
// Record the VU level where error rate climbs, per docs/perf-results.md.
export const options = {
  stages: [
    { duration: '1m', target: 20 },
    { duration: '1m', target: 40 },
    { duration: '1m', target: 60 },
    { duration: '1m', target: 80 },
    { duration: '1m', target: 100 },
    { duration: '1m', target: 0 },
  ],
  thresholds: {
    'http_req_duration{endpoint:chat}': ['p(95)<2000'], // generous ceiling; informational
  },
};

export default function () {
  const chatRes = http.post(`${BASE_URL}/chat`, chatPayload(), {
    ...JSON_HEADERS,
    tags: { endpoint: 'chat' },
  });
  check(chatRes, { 'chat status is 200': (r) => r.status === 200 });

  sleep(1);
}
