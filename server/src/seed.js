const dotenv = require("dotenv");
const mongoose = require("mongoose");

// Local Windows networks sometimes block SRV DNS lookups for `mongodb+srv://`;
// only override DNS locally, never in Vercel/production.
if (!process.env.VERCEL && process.env.NODE_ENV !== "production") {
  const dns = require("dns");
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

const { connectDatabase } = require("./config/db");
const User = require("./models/User");
const { Event } = require("./models/Event");
const { Registration } = require("./models/Registration");

dotenv.config();

/**
 * Helper to create future event dates cleanly relative to seed execution.
 */
function daysFromNow(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(18, 0, 0, 0);
  return date;
}

async function seedDatabase() {
  await connectDatabase();

  // Clear existing collections in dependency order
  await Registration.deleteMany({});
  await Event.deleteMany({});
  await User.deleteMany({});

  // Create realistic demo users (passwords hashed via User pre-save hook)
  const [participantAarav, participantMeera, organizerPriya, organizerRohan] = await User.create([
    {
      name: "Aarav Sharma",
      email: "aarav@eventhub.com",
      password: "Password@123",
      role: "participant",
      organization: "",
    },
    {
      name: "Meera Krishnan",
      email: "meera@eventhub.com",
      password: "Password@123",
      role: "participant",
      organization: "",
    },
    {
      name: "Priya Nair",
      email: "priya@razorpay.com",
      password: "Password@123",
      role: "organizer",
      organization: "Razorpay DevRel",
    },
    {
      name: "Rohan Kulkarni",
      email: "rohan@vercelindia.com",
      password: "Password@123",
      role: "organizer",
      organization: "Vercel Community India",
    },
  ]);

  // 16 varied, realistic tech events across all 4 categories, 3 modes, and varied fees
  const eventsData = [
    {
      title: "React 19 Concurrent UI & Server Actions Lab",
      description:
        "Hands-on workshop exploring React 19 transitions, optimistic updates, and clean form mutations with practical production benchmarks.",
      hostName: "Vercel India",
      category: "Frontend",
      mode: "Online",
      location: "Zoom + Live GitHub Repo",
      fee: 0,
      tags: ["React", "TypeScript", "Server Actions"],
      eventDate: daysFromNow(8),
      createdBy: organizerRohan._id,
    },
    {
      title: "Tailwind CSS v4 Design Systems Workshop",
      description:
        "Build accessible, responsive component primitives using Tailwind CSS tokens, utility composition, and clean spacing scales without bloated overrides.",
      hostName: "Razorpay DevRel",
      category: "Frontend",
      mode: "Hybrid",
      location: "Bengaluru, Koramangala + YouTube Live",
      fee: 299,
      tags: ["Tailwind CSS", "Design Systems", "UI"],
      eventDate: daysFromNow(12),
      createdBy: organizerPriya._id,
    },
    {
      title: "Core Web Vitals & LCP Optimization Clinic",
      description:
        "Diagnose slow Largest Contentful Paint, eliminate render-blocking assets, and profile client bundles using Chrome DevTools.",
      hostName: "Cloudflare Devs",
      category: "Frontend",
      mode: "Online",
      location: "Google Meet",
      fee: 0,
      tags: ["Performance", "LCP", "Web Vitals"],
      eventDate: daysFromNow(16),
      createdBy: organizerRohan._id,
    },
    {
      title: "Accessible React Component Architecture",
      description:
        "Deep dive into keyboard navigation, ARIA patterns, focus traps, and color contrast auditing for enterprise web applications.",
      hostName: "React India Guild",
      category: "Frontend",
      mode: "Offline",
      location: "Bengaluru, Indiranagar Co-Work",
      fee: 499,
      tags: ["Accessibility", "ARIA", "React"],
      eventDate: daysFromNow(21),
      createdBy: organizerPriya._id,
    },
    {
      title: "Idempotent Payment APIs with Node.js & Express",
      description:
        "Design resilient checkout webhooks, idempotency keys, and clean Express MVC layers capable of surviving network retries safely.",
      hostName: "Razorpay DevRel",
      category: "Backend",
      mode: "Hybrid",
      location: "Bengaluru HQ + Zoom Stream",
      fee: 499,
      tags: ["Node.js", "Express", "REST API"],
      eventDate: daysFromNow(10),
      createdBy: organizerPriya._id,
    },
    {
      title: "Postman API Contract Testing Bootcamp",
      description:
        "Write automated contract assertions, Newman CI pipelines, and schema validations to catch breaking API changes before deployment.",
      hostName: "Postman Community",
      category: "Backend",
      mode: "Online",
      location: "Discord Stage + Sandbox",
      fee: 0,
      tags: ["Postman", "API Testing", "OpenAPI"],
      eventDate: daysFromNow(14),
      createdBy: organizerRohan._id,
    },
    {
      title: "MongoDB Aggregation Pipelines Masterclass",
      description:
        "Optimize compound indexes, `$lookup` joins, and analytics `$group` pipelines for high-traffic MERN applications.",
      hostName: "MongoDB User Group",
      category: "Backend",
      mode: "Offline",
      location: "Hyderabad, HITEC City Hub",
      fee: 699,
      tags: ["MongoDB", "Aggregation", "Indexing"],
      eventDate: daysFromNow(24),
      createdBy: organizerPriya._id,
    },
    {
      title: "High-Throughput Event Queues with Redis",
      description:
        "Learn Redis Streams, dead-letter queues, rate limiting, and backpressure strategies for scalable Node.js microservices.",
      hostName: "Stripe Engineering Circle",
      category: "Backend",
      mode: "Online",
      location: "Zoom Webinar",
      fee: 399,
      tags: ["Redis", "Queues", "Microservices"],
      eventDate: daysFromNow(28),
      createdBy: organizerRohan._id,
    },
    {
      title: "Production RAG Evaluation & Guardrails",
      description:
        "Measure retrieval precision, hallucination rates, and latency budgets in Retrieval-Augmented Generation pipelines.",
      hostName: "Hugging Face India",
      category: "AI",
      mode: "Online",
      location: "YouTube Live + Colab",
      fee: 0,
      tags: ["RAG", "LLM", "Evaluation"],
      eventDate: daysFromNow(9),
      createdBy: organizerRohan._id,
    },
    {
      title: "Building Tool-Calling Agents in TypeScript",
      description:
        "Build deterministic multi-step AI agents with strict JSON schema validation, retry bounds, and observability traces.",
      hostName: "LangChain Builders",
      category: "AI",
      mode: "Hybrid",
      location: "Pune, Viman Nagar + Zoom",
      fee: 999,
      tags: ["Agents", "TypeScript", "LLM"],
      eventDate: daysFromNow(18),
      createdBy: organizerPriya._id,
    },
    {
      title: "Fine-Tuning Open Weights Models Locally",
      description:
        "Hands-on LoRA & QLoRA fine-tuning session covering dataset curation, quantization tradeoffs, and local inference benchmarking.",
      hostName: "PyData Pune",
      category: "AI",
      mode: "Offline",
      location: "Pune, Baner Tech Park",
      fee: 1499,
      tags: ["PyTorch", "LoRA", "Open Source"],
      eventDate: daysFromNow(32),
      createdBy: organizerPriya._id,
    },
    {
      title: "Vector Search & Hybrid Retrieval Workshop",
      description:
        "Combine BM25 lexical matching with dense vector embeddings using pgvector to dramatically improve developer docs search.",
      hostName: "Supabase India",
      category: "AI",
      mode: "Online",
      location: "Discord Live",
      fee: 199,
      tags: ["Vector DB", "pgvector", "Search"],
      eventDate: daysFromNow(20),
      createdBy: organizerRohan._id,
    },
    {
      title: "Kubernetes Troubleshooting & Pod Security",
      description:
        "Debug CrashLoopBackOff pods, RBAC policies, network policies, and readiness probes in a live cluster lab.",
      hostName: "CNCF Bengaluru",
      category: "DevOps",
      mode: "Offline",
      location: "Bengaluru, HSR Layout",
      fee: 799,
      tags: ["Kubernetes", "Security", "Containers"],
      eventDate: daysFromNow(22),
      createdBy: organizerPriya._id,
    },
    {
      title: "OpenTelemetry & Grafana Dashboards Live",
      description:
        "Instrument Express APIs with OpenTelemetry traces and build actionable SLO burn-rate alerts in Grafana.",
      hostName: "Grafana Labs Meetup",
      category: "DevOps",
      mode: "Online",
      location: "Zoom + Live Sandbox",
      fee: 0,
      tags: ["Grafana", "OpenTelemetry", "Observability"],
      eventDate: daysFromNow(15),
      createdBy: organizerRohan._id,
    },
    {
      title: "Zero-Downtime Docker & GitHub Actions CI/CD",
      description:
        "Multi-stage Docker builds, container vulnerability scanning, and automated blue-green rollouts using GitHub Actions.",
      hostName: "Docker Delhi NCR",
      category: "DevOps",
      mode: "Hybrid",
      location: "Gurugram CyberHub + Live Stream",
      fee: 349,
      tags: ["Docker", "CI/CD", "GitHub Actions"],
      eventDate: daysFromNow(26),
      createdBy: organizerPriya._id,
    },
    {
      title: "Edge Workers & Global KV Caching Lab",
      description:
        "Deploy globally distributed API middleware at the edge with sub-30ms cold starts and stale-while-revalidate caching.",
      hostName: "Cloudflare Devs",
      category: "DevOps",
      mode: "Online",
      location: "Streamyard Live",
      fee: 0,
      tags: ["Edge", "Serverless", "CDN"],
      eventDate: daysFromNow(30),
      createdBy: organizerRohan._id,
    },
  ];

  const createdEvents = await Event.insertMany(eventsData);

  // Add realistic bookmarks for Aarav so his Participant Dashboard Bookmarks tab is populated
  participantAarav.bookmarks = [createdEvents[0]._id, createdEvents[8]._id];
  await participantAarav.save();

  // Add sample registrations so both Participant & Organizer dashboards show live records
  await Registration.create([
    {
      event: createdEvents[1]._id, // Priya's Tailwind workshop
      participant: participantAarav._id,
      status: "registered",
    },
    {
      event: createdEvents[4]._id, // Priya's Payment APIs workshop
      participant: participantAarav._id,
      status: "accepted",
    },
    {
      event: createdEvents[1]._id, // Priya's Tailwind workshop
      participant: participantMeera._id,
      status: "accepted",
    },
    {
      event: createdEvents[4]._id, // Priya's Payment APIs workshop
      participant: participantMeera._id,
      status: "registered",
    },
    {
      event: createdEvents[0]._id, // Rohan's React 19 workshop
      participant: participantMeera._id,
      status: "registered",
    },
  ]);

  console.log("Seeded EventHub database successfully:");
  console.log(`- Users: 4 (2 participants, 2 organizers)`);
  console.log(`- Events: ${createdEvents.length}`);
  console.log(`- Demo Participant: aarav@eventhub.com / Password@123`);
  console.log(`- Demo Organizer 1: priya@razorpay.com / Password@123`);
  console.log(`- Demo Organizer 2: rohan@vercelindia.com / Password@123`);
}

if (require.main === module) {
  seedDatabase()
    .then(async () => {
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error("Seed failed:", err);
      await mongoose.disconnect();
      process.exit(1);
    });
}

module.exports = { seedDatabase };
