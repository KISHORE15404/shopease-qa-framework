import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL, chatPayload, JSON_HEADERS } from './config.js';

// Phase 8 profile: Spike — sudden jump to 50 users.
export const options = {
  stages: [
    { duration: '10s', target: 2 },   // baseline
    { duration: '10s', target: 50 },  // sudden spike
    { duration: '1m', target: 50 },   // hold spike
    { duration: '10s', target: 2 },   // drop back
    { duration: '30s', target: 2 },   // recovery observation
  ],
  thresholds: {
    'http_req_duration{endpoint:chat}': ['p(95)<2000'], // informational ceiling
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
