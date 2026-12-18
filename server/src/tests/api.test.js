const assert = require("node:assert/strict");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const app = require("../app");
const { connectDatabase } = require("../config/db");

dotenv.config();

const TEST_MONGO_URI = "mongodb://127.0.0.1:27017/eventhub_fsp_api_test";

async function runRequest(baseUrl, path, { method = "GET", token, body, headers = {} } = {}) {
  const finalHeaders = { ...headers };
  if (body !== undefined) {
    finalHeaders["Content-Type"] = "application/json";
  }
  if (token) {
    finalHeaders.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: finalHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => ({}));
  return { status: response.status, headers: response.headers, data };
}

async function runApiTests() {
  // Ensure JWT_SECRET exists during test runs even if .env is omitted
  process.env.JWT_SECRET = process.env.JWT_SECRET || "eventhub_test_jwt_secret";
  process.env.CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

  await connectDatabase(TEST_MONGO_URI);
  await mongoose.connection.dropDatabase();

  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  let passed = 0;
  function check(label, fn) {
    return fn().then(() => {
      passed += 1;
      console.log(`PASS: ${label}`);
    });
  }

  try {
    let participantToken = "";
    let organizer1Token = "";
    let organizer2Token = "";
    let createdEventId = "";
    let registrationId = "";

    await check("Health check returns 200 OK", async () => {
      const res = await runRequest(baseUrl, "/api/health");
      assert.equal(res.status, 200);
      assert.equal(res.data.ok, true);
    });

    await check("Auth register rejects invalid email without TLD (400)", async () => {
      const res = await runRequest(baseUrl, "/api/auth/register", {
        method: "POST",
        body: {
          name: "Bad Email User",
          email: "not-a-valid-email@localhost",
          password: "Password@123",
          role: "participant",
        },
      });
      assert.equal(res.status, 400);
    });

    await check("Auth register creates Participant without returning password (201)", async () => {
      const res = await runRequest(baseUrl, "/api/auth/register", {
        method: "POST",
        body: {
          name: "Test Participant",
          email: "participant.test@example.com",
          password: "Password@123",
          role: "participant",
        },
      });
      assert.equal(res.status, 201);
      assert.ok(res.data.token);
      assert.equal(res.data.user.password, undefined);
      assert.equal(res.data.user.role, "participant");
      participantToken = res.data.token;
    });

    await check("Auth register rejects duplicate email (409)", async () => {
      const res = await runRequest(baseUrl, "/api/auth/register", {
        method: "POST",
        body: {
          name: "Duplicate User",
          email: "participant.test@example.com",
          password: "Password@123",
          role: "participant",
        },
      });
      assert.equal(res.status, 409);
    });

    await check("Auth register creates Organizer 1 and Organizer 2 without password", async () => {
      const res1 = await runRequest(baseUrl, "/api/auth/register", {
        method: "POST",
        body: {
          name: "Organizer One",
          email: "org1@razorpay.com",
          password: "Password@123",
          role: "organizer",
          organization: "Razorpay DevRel",
        },
      });
      assert.equal(res1.status, 201);
      assert.equal(res1.data.user.password, undefined);
      organizer1Token = res1.data.token;

      const res2 = await runRequest(baseUrl, "/api/auth/register", {
        method: "POST",
        body: {
          name: "Organizer Two",
          email: "org2@vercelindia.com",
          password: "Password@123",
          role: "organizer",
          organization: "Vercel India",
        },
      });
      assert.equal(res2.status, 201);
      assert.equal(res2.data.user.password, undefined);
      organizer2Token = res2.data.token;
    });

    await check("Auth login rejects wrong password (401) and accepts valid creds (200)", async () => {
      const bad = await runRequest(baseUrl, "/api/auth/login", {
        method: "POST",
        body: { email: "org1@razorpay.com", password: "WrongPassword" },
      });
      assert.equal(bad.status, 401);

      const good = await runRequest(baseUrl, "/api/auth/login", {
        method: "POST",
        body: { email: "org1@razorpay.com", password: "Password@123" },
      });
      assert.equal(good.status, 200);
      assert.equal(good.data.user.password, undefined);
    });

    await check("GET /api/auth/me enforces protect (401) and omits password (200)", async () => {
      const unauth = await runRequest(baseUrl, "/api/auth/me");
      assert.equal(unauth.status, 401);

      const auth = await runRequest(baseUrl, "/api/auth/me", { token: participantToken });
      assert.equal(auth.status, 200);
      assert.equal(auth.data.user.password, undefined);
    });

    await check("RBAC: Participant blocked from Organizer routes (403 Forbidden)", async () => {
      const createAttempt = await runRequest(baseUrl, "/api/events", {
        method: "POST",
        token: participantToken,
        body: {
          title: "Unauthorized Event",
          description: "Participant should never be allowed to create events.",
          hostName: "Hacker",
          category: "AI",
          mode: "Online",
          location: "Zoom",
          fee: 0,
          eventDate: new Date(Date.now() + 7 * 86400000).toISOString(),
        },
      });
      assert.equal(createAttempt.status, 403);

      const myEventsAttempt = await runRequest(baseUrl, "/api/events/my", {
        token: participantToken,
      });
      assert.equal(myEventsAttempt.status, 403);
    });

    await check("Event validation rejects negative fee and past eventDate (400)", async () => {
      const negativeFee = await runRequest(baseUrl, "/api/events", {
        method: "POST",
        token: organizer1Token,
        body: {
          title: "Invalid Negative Fee Event",
          description: "Should fail fee validation cleanly.",
          hostName: "Razorpay DevRel",
          category: "Backend",
          mode: "Online",
          location: "Zoom",
          fee: -50,
          eventDate: new Date(Date.now() + 7 * 86400000).toISOString(),
        },
      });
      assert.equal(negativeFee.status, 400);

      const pastDate = await runRequest(baseUrl, "/api/events", {
        method: "POST",
        token: organizer1Token,
        body: {
          title: "Invalid Past Date Event",
          description: "Should fail future date validation cleanly.",
          hostName: "Razorpay DevRel",
          category: "Backend",
          mode: "Online",
          location: "Zoom",
          fee: 100,
          eventDate: new Date(Date.now() - 2 * 86400000).toISOString(),
        },
      });
      assert.equal(pastDate.status, 400);
    });

    await check("Organizer 1 creates valid event (201) and Organizer 2 gets 403 on PATCH", async () => {
      const created = await runRequest(baseUrl, "/api/events", {
        method: "POST",
        token: organizer1Token,
        body: {
          title: "Production Node API Security Lab",
          description: "Learn JWT hardening, rate limiting, and RBAC guards in Express.",
          hostName: "Razorpay DevRel",
          category: "Backend",
          mode: "Hybrid",
          location: "Bengaluru + YouTube Live",
          fee: 250,
          tags: ["Node.js", "Express", "RBAC"],
          eventDate: new Date(Date.now() + 10 * 86400000).toISOString(),
        },
      });
      assert.equal(created.status, 201);
      createdEventId = created.data.event._id;

      // Also create a second free AI event via Organizer 2 for search/filter checks
      const created2 = await runRequest(baseUrl, "/api/events", {
        method: "POST",
        token: organizer2Token,
        body: {
          title: "RAG Systems Testing Clinic",
          description: "Evaluate LLM outputs and retrieval pipelines reliably.",
          hostName: "Vercel India",
          category: "AI",
          mode: "Online",
          location: "Zoom",
          fee: 0,
          tags: ["AI", "RAG", "LLM"],
          eventDate: new Date(Date.now() + 14 * 86400000).toISOString(),
        },
      });
      assert.equal(created2.status, 201);

      // Wrong-owner PATCH attempt by Organizer 2 on Organizer 1's event
      const wrongOwnerEdit = await runRequest(baseUrl, `/api/events/${createdEventId}`, {
        method: "PATCH",
        token: organizer2Token,
        body: { title: "Hijacked Event Title" },
      });
      assert.equal(wrongOwnerEdit.status, 403);

      // Owner Organizer 1 PATCH succeeds
      const ownerEdit = await runRequest(baseUrl, `/api/events/${createdEventId}`, {
        method: "PATCH",
        token: organizer1Token,
        body: { fee: 299 },
      });
      assert.equal(ownerEdit.status, 200);
      assert.equal(ownerEdit.data.event.fee, 299);
    });

    await check("Public events search/filter/sort + detail validation + safe populate", async () => {
      const searchRes = await runRequest(baseUrl, "/api/events?search=rag&category=AI&mode=Online&maxFee=0");
      assert.equal(searchRes.status, 200);
      assert.equal(searchRes.data.events.length, 1);
      assert.equal(searchRes.data.events[0].hostName, "Vercel India");
      assert.equal(searchRes.data.events[0].createdBy.password, undefined);
      assert.equal(searchRes.data.events[0].createdBy.email, undefined);

      const sortAsc = await runRequest(baseUrl, "/api/events?sort=fee-asc");
      assert.equal(sortAsc.status, 200);
      assert.equal(sortAsc.data.events[0].fee, 0);

      const badId = await runRequest(baseUrl, "/api/events/not-valid-objectid");
      assert.equal(badId.status, 400);
    });

    await check("Organizer blocked from Bookmark & Register (403); Participant flow succeeds", async () => {
      const orgBookmark = await runRequest(baseUrl, `/api/bookmarks/${createdEventId}`, {
        method: "POST",
        token: organizer1Token,
      });
      assert.equal(orgBookmark.status, 403);

      const orgRegister = await runRequest(baseUrl, `/api/registrations/${createdEventId}`, {
        method: "POST",
        token: organizer1Token,
      });
      assert.equal(orgRegister.status, 403);

      const bookmarkAdd = await runRequest(baseUrl, `/api/bookmarks/${createdEventId}`, {
        method: "POST",
        token: participantToken,
      });
      assert.equal(bookmarkAdd.status, 200);
      assert.equal(bookmarkAdd.data.bookmarked, true);

      const regCreate = await runRequest(baseUrl, `/api/registrations/${createdEventId}`, {
        method: "POST",
        token: participantToken,
      });
      assert.equal(regCreate.status, 201);
      registrationId = regCreate.data.registration._id;

      // Duplicate registration blocked with 400
      const regDup = await runRequest(baseUrl, `/api/registrations/${createdEventId}`, {
        method: "POST",
        token: participantToken,
      });
      assert.equal(regDup.status, 400);
    });

    await check("Attendee management enforces owner-only 403 and updates status cleanly", async () => {
      const partAttendees = await runRequest(baseUrl, `/api/registrations/event/${createdEventId}`, {
        token: participantToken,
      });
      assert.equal(partAttendees.status, 403);

      const wrongOrgAttendees = await runRequest(baseUrl, `/api/registrations/event/${createdEventId}`, {
        token: organizer2Token,
      });
      assert.equal(wrongOrgAttendees.status, 403);

      const ownerAttendees = await runRequest(baseUrl, `/api/registrations/event/${createdEventId}`, {
        token: organizer1Token,
      });
      assert.equal(ownerAttendees.status, 200);
      assert.equal(ownerAttendees.data.attendees.length, 1);
      assert.equal(ownerAttendees.data.attendees[0].participant.password, undefined);

      // Wrong organizer cannot accept/reject
      const wrongOrgStatus = await runRequest(baseUrl, `/api/registrations/${registrationId}/status`, {
        method: "PATCH",
        token: organizer2Token,
        body: { status: "accepted" },
      });
      assert.equal(wrongOrgStatus.status, 403);

      // Owner organizer can accept attendee
      const ownerStatus = await runRequest(baseUrl, `/api/registrations/${registrationId}/status`, {
        method: "PATCH",
        token: organizer1Token,
        body: { status: "accepted" },
      });
      assert.equal(ownerStatus.status, 200);
      assert.equal(ownerStatus.data.registration.status, "accepted");
    });

    await check("Participant withdraws registration cleanly", async () => {
      const withdraw = await runRequest(baseUrl, `/api/registrations/${createdEventId}`, {
        method: "DELETE",
        token: participantToken,
      });
      assert.equal(withdraw.status, 200);

      const myRegs = await runRequest(baseUrl, "/api/registrations/my", {
        token: participantToken,
      });
      assert.equal(myRegs.status, 200);
      assert.equal(myRegs.data.registrations.length, 0);
    });

    await check("Explicit CORS allows localhost:5173 and blocks unknown origins", async () => {
      const allowed = await runRequest(baseUrl, "/api/events", {
        headers: { Origin: "http://localhost:5173" },
      });
      assert.equal(allowed.status, 200);
      assert.equal(allowed.headers.get("access-control-allow-origin"), "http://localhost:5173");

      const blocked = await runRequest(baseUrl, "/api/events", {
        headers: { Origin: "https://untrusted-site.example.com" },
      });
      assert.equal(blocked.status, 403);
    });

    console.log(`\nALL ${passed} API TESTS PASSED SUCCESSFULLY!`);
  } finally {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    server.close();
  }
}

runApiTests().catch((error) => {
  console.error("API test suite failed:", error);
  process.exit(1);
});
