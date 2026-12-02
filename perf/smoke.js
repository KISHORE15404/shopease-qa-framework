import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL, chatPayload, JSON_HEADERS, COMMON_THRESHOLDS } from './config.js';

// Phase 8 profile: Smoke — 1 user for 1 minute.
// Confirms the app behaves correctly under minimal load before heavier profiles run.
export const options = {
  vus: 1,
  duration: '1m',
  thresholds: COMMON_THRESHOLDS,
};

export default function () {
  const healthRes = http.get(`${BASE_URL}/health`, { tags: { endpoint: 'health' } });
  check(healthRes, { 'health status is 200': (r) => r.status === 200 });

  const chatRes = http.post(`${BASE_URL}/chat`, chatPayload(), {
    ...JSON_HEADERS,
    tags: { endpoint: 'chat' },
  });
  check(chatRes, {
    'chat status is 200': (r) => r.status === 200,
    'chat response has answer': (r) => {
      try {
        return typeof JSON.parse(r.body).answer === 'string';
      } catch {
        return false;
      }
    },
  });

  sleep(1);
}
