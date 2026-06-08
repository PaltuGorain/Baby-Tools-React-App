import prisma from "../db.server";

export async function loader() {
  return new Response(
    JSON.stringify({
      success: true,
      message: "API working",
    }),
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    }
  );
}

export async function action({ request }) {
  try {
    const formData = await request.formData();

    const entry = await prisma.leaderboardEntry.create({
      data: {
        parentName: formData.get("parentName"),
        city: formData.get("city"),
        category: formData.get("category"),
        points: parseInt(formData.get("points") || "0"),
      },
    });

    return new Response(
      JSON.stringify({
        success: true,
        entry,
      }),
      {
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        message: error.message,
      }),
      {
        status: 500,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  }
}