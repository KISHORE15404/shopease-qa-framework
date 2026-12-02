import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL, chatPayload, JSON_HEADERS, COMMON_THRESHOLDS } from './config.js';

// Phase 8 profile: Load — ramp to 20 users for 5 minutes.
export const options = {
  stages: [
    { duration: '1m', target: 20 },  // ramp up
    { duration: '3m', target: 20 },  // sustain
    { duration: '1m', target: 0 },   // ramp down
  ],
  thresholds: COMMON_THRESHOLDS,
};

export default function () {
  const chatRes = http.post(`${BASE_URL}/chat`, chatPayload(), {
    ...JSON_HEADERS,
    tags: { endpoint: 'chat' },
  });
  check(chatRes, { 'chat status is 200': (r) => r.status === 200 });

  sleep(Math.random() * 2 + 1); // 1-3s think time between requests
}
