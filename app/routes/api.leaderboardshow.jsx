import prisma from "../db.server";

export async function loader({ request }) {
  const leaderboardData = await prisma.leaderboardEntry.findMany({
    orderBy: { createdAt: "desc" },
    take: 7,
  });

  return new Response(JSON.stringify({
    success: true,
    data: leaderboardData,
  }), {
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}



