import test from 'node:test'
import assert from 'node:assert/strict'
const ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301'
const S = await import('../middleware/session.js')
test('비밀값이 없으면 로그인이 닫힌다', () => { delete process.env.SESSION_SECRET; assert.equal(S.checkCode(''), false); assert.equal(S.checkCode(undefined), false); assert.equal(S.verify(S.issue(ID)), null) })
test('서명을 고치거나 남의 번호로 바꾸거나 시간이 지나면 거절한다', () => {
  process.env.SESSION_SECRET = 'x'.repeat(40); process.env.DEMO_CODE = 'code-1234'
  const t = S.issue(ID); assert.equal(S.verify(t), ID)
  assert.equal(S.verify(t.replace('3f2504e0', '3f2504e1')), null); assert.equal(S.verify(t.slice(0, -1) + (t.endsWith('A') ? 'B' : 'A')), null)
  assert.equal(S.verify(t, Date.now() + 13 * 3600e3), null); assert.equal(S.read({ headers: { cookie: `dhs_s=${t}` } }), ID); assert.equal(S.read({ headers: { 'x-user-id': ID } }), null)
  process.env.SESSION_SECRET = 'y'.repeat(40); assert.equal(S.verify(t), null)
  for (const w of ['HttpOnly', 'Secure', 'SameSite=Strict']) assert.ok(S.cookie(t).includes(w))
})
test('예약 금액은 서버 가격표로만 정한다', async () => {
  process.env.DATABASE_URL ||= 'postgresql://u:p@localhost/x'
  const { Booking, total } = await import('../routes/reservations.js'); const b = { packageExternalId: 'pass-2day', checkIn: '2027-01-01', checkOut: '2027-01-02', guests: 2 }
  assert.equal(total(Booking.parse(b)), 16000); assert.equal(Booking.safeParse({ ...b, totalPrice: 1 }).success, false); assert.equal(Booking.safeParse({ ...b, guests: -1 }).success, false); assert.equal(Booking.safeParse({ ...b, packageExternalId: 'x' }).success, false)
})
