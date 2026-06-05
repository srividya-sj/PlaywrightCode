import { test, expect } from '@playwright/test';

const API_BASE = 'http://localhost:8080';

test.describe('API Contract Tests', () => {

  // TC-26: GET /api/overview returns valid shape
  test('TC-26 overview API returns 200 with required fields', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/overview`);
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body).toHaveProperty('totalPolicies');
    expect(body).toHaveProperty('activePolicies');
    expect(body).toHaveProperty('claimsRatio');
  });

  // TC-27: GET /api/transactions/recent?limit=10 returns exactly 10 records
  test('TC-27 transactions API returns exactly 10 records', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/transactions/recent?limit=10`);
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(Array.isArray(body)).toBeTruthy();
    expect(body).toHaveLength(10);
  });

  // TC-28: GET /api/analysis/by-category returns non-empty array with required fields
  test('TC-28 category analysis API returns non-empty array with correct shape', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/analysis/by-category`);
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(Array.isArray(body)).toBeTruthy();
    expect(body.length).toBeGreaterThan(0);

    const first = body[0];
    expect(first).toHaveProperty('category');
    expect(first).toHaveProperty('claimCount');
    expect(first).toHaveProperty('totalAmount');
  });

  // TC-29: GET /api/budget-vs-actual returns non-empty array with budget and actual fields
  test('TC-29 budget vs actual API returns data with budget and actual fields', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/budget-vs-actual`);
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(Array.isArray(body)).toBeTruthy();
    expect(body.length).toBeGreaterThan(0);

    const first = body[0];
    expect(first).toHaveProperty('budget');
    expect(first).toHaveProperty('actual');
  });

  // TC-30: GET /api/policies/POL001/claims returns paginated shape
  test('TC-30 claim history API returns paginated response shape', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/policies/POL001/claims`);
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body).toHaveProperty('claims');
    expect(body).toHaveProperty('totalCount');
    expect(body).toHaveProperty('page');
    expect(body).toHaveProperty('pageSize');
    expect(Array.isArray(body.claims)).toBeTruthy();
  });

});
