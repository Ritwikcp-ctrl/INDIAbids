import { prisma } from "./lib/prisma.js";
import { DEFAULT_BID_INCREMENT_PAISE, INDIAN_STATES, NATIONAL_MIN_BID_PAISE, slugifyStateName, STATE_MIN_BID_PAISE, } from "./modules/boards/india-states.js";
export const realCategories = [
    {
        name: "Media and News",
        slug: "media-news",
        description: "Newspapers, digital media portals, newsletters, and press outlets",
    },
    {
        name: "Real Estate and Property",
        slug: "real-estate-property",
        description: "Brokers, builders, commercial property, and residential rentals",
    },
    {
        name: "Travel, Local and Lifestyle",
        slug: "travel-local-lifestyle",
        description: "Tours, travel agencies, city guides, luxury experiences, and lifestyle brands",
    },
    {
        name: "Sales and Lead Generation",
        slug: "sales-lead-generation",
        description: "B2B lead generation, cold outreach agencies, sales tech, and CRM partners",
    },
    {
        name: "Podcasting",
        slug: "podcasting",
        description: "Audio shows, podcast production agencies, hosts, and audio platforms",
    },
    {
        name: "YouTube Channels",
        slug: "youtube-channels",
        description: "Creators, video channels, review shows, and media networks",
    },
    {
        name: "Instagram Profiles & Creators",
        slug: "instagram-creators",
        description: "Influencers, creators, aesthetic brands, and social agency profiles",
    },
    {
        name: "AI Media Generation",
        slug: "ai-media-generation",
        description: "Generative AI art, synthetic media, voice synthesis, and video AI tools",
    },
    {
        name: "Writing and Content",
        slug: "writing-content",
        description: "Copywriters, ghostwriting agencies, technical writers, and content studios",
    },
    {
        name: "Fund Asking & Startups",
        slug: "fund-asking",
        description: "Early-stage founders pitching for pre-seed, seed, and angel capital",
    },
    {
        name: "Ventures (Fund Providing Companies)",
        slug: "ventures-capital",
        description: "Venture capital funds, angel syndicates, micro-VCs, and incubators",
    },
    {
        name: "Design and Creative",
        slug: "design-creative",
        description: "UI/UX agencies, branding studios, 3D artists, and creative directors",
    },
    {
        name: "Product and Management",
        slug: "product-management",
        description: "Product strategy consultants, PM tools, roadmapping, and agile services",
    },
    {
        name: "Games and Entertainment",
        slug: "games-entertainment",
        description: "Game studios, esports teams, animation houses, and interactive media",
    },
    {
        name: "Ecommerce and Retail",
        slug: "ecommerce-retail",
        description: "Direct-to-consumer brands, online stores, marketplace sellers, and retail",
    },
    {
        name: "Restaurants & Cafes",
        slug: "restaurants-cafes",
        description: "Fine dining, bistros, bakeries, cafes, and culinary brands across India",
    },
    {
        name: "Hotels & Stays",
        slug: "hotels-stays",
        description: "Boutique hotels, luxury resorts, homestays, and bed & breakfasts",
    },
    {
        name: "Local Dhaba in State",
        slug: "local-dhaba",
        description: "Highway dhabas, local food spots, authentic regional delicacies",
    },
    {
        name: "Education and Learning",
        slug: "education-learning",
        description: "EdTech, coaching institutes, online academies, and skill bootcamps",
    },
    {
        name: "Hiring and Jobs Careers",
        slug: "hiring-jobs-careers",
        description: "Staffing agencies, job boards, headhunters, and executive recruitment",
    },
    {
        name: "Health, Fitness and Wellness",
        slug: "health-fitness-wellness",
        description: "Gyms, yoga studios, health supplements, fitness coaching, and nutrition",
    },
    {
        name: "Developer Tools and GitHub Accounts",
        slug: "developer-tools-github",
        description: "Open-source projects, developer tools, CLI utilities, and engineering profiles",
    },
    {
        name: "Crypto, Web3 and Investing",
        slug: "crypto-web3-investing",
        description: "Web3 protocols, crypto research, wealth advisory, and algorithmic trading",
    },
];
export const indianStates = [...INDIAN_STATES];
/**
 * Idempotently ensures the 23 curated categories and 851 boards (23 National at ₹200 min +
 * 828 State/UT boards at ₹100 min) exist with current pricing, without modifying real user data.
 */
export async function seedCategoriesAndBoards() {
    console.log("Syncing 23 real categories and 851 National/State boards (non-destructive)...");
    let totalBoards = 0;
    for (const catData of realCategories) {
        const category = await prisma.category.upsert({
            where: { slug: catData.slug },
            update: {
                name: catData.name,
                description: catData.description,
            },
            create: {
                name: catData.name,
                slug: catData.slug,
                description: catData.description,
            },
        });
        // 1. National Board (scope: NATIONAL, state: null, minBidPaise: 20,000 = ₹200)
        const nationalKey = `${category.slug}-national`;
        await prisma.board.upsert({
            where: { key: nationalKey },
            update: {
                categoryId: category.id,
                name: `${category.name} - National`,
                scope: "NATIONAL",
                state: null,
                country: "IN",
                minBidPaise: NATIONAL_MIN_BID_PAISE,
                bidIncrementPaise: DEFAULT_BID_INCREMENT_PAISE,
                status: "ACTIVE",
            },
            create: {
                categoryId: category.id,
                key: nationalKey,
                name: `${category.name} - National`,
                scope: "NATIONAL",
                state: null,
                country: "IN",
                minBidPaise: NATIONAL_MIN_BID_PAISE, // ₹200
                bidIncrementPaise: DEFAULT_BID_INCREMENT_PAISE, // ₹1
                status: "ACTIVE",
            },
        });
        totalBoards++;
        // 2. State Boards (scope: STATE, state: stateName, minBidPaise: 10,000 = ₹100)
        const stateChunkSize = 9;
        for (let i = 0; i < INDIAN_STATES.length; i += stateChunkSize) {
            const chunk = INDIAN_STATES.slice(i, i + stateChunkSize);
            await Promise.all(chunk.map((state) => {
                const stateKey = `${category.slug}-${slugifyStateName(state)}`;
                return prisma.board.upsert({
                    where: { key: stateKey },
                    update: {
                        categoryId: category.id,
                        name: `${category.name} - ${state}`,
                        scope: "STATE",
                        state,
                        country: "IN",
                        minBidPaise: STATE_MIN_BID_PAISE,
                        bidIncrementPaise: DEFAULT_BID_INCREMENT_PAISE,
                        status: "ACTIVE",
                    },
                    create: {
                        categoryId: category.id,
                        key: stateKey,
                        name: `${category.name} - ${state}`,
                        scope: "STATE",
                        state,
                        country: "IN",
                        minBidPaise: STATE_MIN_BID_PAISE, // ₹100
                        bidIncrementPaise: DEFAULT_BID_INCREMENT_PAISE, // ₹1
                        status: "ACTIVE",
                    },
                });
            }));
            totalBoards += chunk.length;
        }
    }
    console.log(`Synced ${realCategories.length} categories and ${totalBoards} boards safely.`);
}
export async function cleanAndSeed() {
    if (process.env.NODE_ENV === "production") {
        throw new Error("Refusing to truncate database tables when NODE_ENV=production.");
    }
    if (process.env.CONFIRM_RESET !== "YES") {
        throw new Error("Destructive reset requires CONFIRM_RESET=YES.");
    }
    console.log("Purging previous test data from Postgres...");
    await prisma.$executeRawUnsafe(`TRUNCATE TABLE "PaymentWebhookEvent", "Bid", "Payment", "BoardMembership", "Business", "AuthSession", "User" CASCADE;`);
    await prisma.$executeRawUnsafe(`TRUNCATE TABLE "Board", "Category" CASCADE;`);
    await seedCategoriesAndBoards();
}
if (process.argv[1]?.endsWith("seed.ts")) {
    const shouldReset = process.argv.includes("--reset");
    const task = shouldReset ? cleanAndSeed() : seedCategoriesAndBoards();
    task
        .then(() => process.exit(0))
        .catch((err) => {
        console.error("Seed error:", err);
        process.exit(1);
    });
}
