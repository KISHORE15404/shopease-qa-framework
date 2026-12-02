import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL, chatPayload, JSON_HEADERS, COMMON_THRESHOLDS } from './config.js';

// Phase 8 profile (optional): Soak — 15 minutes at moderate load.
// Useful for catching memory/resource leaks or slow degradation over time.
export const options = {
  vus: 10,
  duration: '15m',
  thresholds: COMMON_THRESHOLDS,
};

export default function () {
  const chatRes = http.post(`${BASE_URL}/chat`, chatPayload(), {
    ...JSON_HEADERS,
    tags: { endpoint: 'chat' },
  });
  check(chatRes, { 'chat status is 200': (r) => r.status === 200 });

  sleep(2);
}
