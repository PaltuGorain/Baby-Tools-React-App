import prisma from "../db.server";

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function action({ request }) {
  try {
    const formData = await request.formData();

    const gender = formData.get("gender");
    const alphabet = formData.get("alphabet");
    const meaning = formData.get("meaning");
    const origin = formData.get("origin");
    const religion = formData.get("religion");
    const numerologyNumber = formData.get("numerologyNumber");

    if (!gender || !alphabet || !numerologyNumber) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Please select Gender, Alphabet and Numerology Number.",
        }),
        { status: 400, headers }
      );
    }

    // -----------------------------
    // 🧠 1. STRONG FILTER (ALL CONDITIONS)
    // -----------------------------
    const strictWhere = {
      AND: [
        { gender: gender.trim() },
        { startingAlphabet: alphabet.trim() },
        { numerologyNumber: Number(numerologyNumber) },
      ],
    };

    if (meaning) {
      strictWhere.AND.push({
        meaning: { contains: meaning.trim() },
      });
    }

    if (origin) {
      strictWhere.AND.push({
        origin: { contains: origin.trim() },
      });
    }

    if (religion) {
      strictWhere.AND.push({
        religion: religion.trim() },
      );
    }

    // -----------------------------
    // 🔍 STEP 1: TRY STRICT SEARCH
    // -----------------------------
    let names = await prisma.babyName.findMany({
      where: strictWhere,
      orderBy: { name: "asc" },
    });

    let usedFallback = false;

    // -----------------------------
    // 🔁 STEP 2: IF NO RESULT → FALLBACK SEARCH
    // -----------------------------
    if (names.length === 0) {
      usedFallback = true;

      names = await prisma.babyName.findMany({
        where: {
          AND: [
            { gender: gender.trim() },
            { startingAlphabet: alphabet.trim() },
            { numerologyNumber: Number(numerologyNumber) },
          ],
        },
        orderBy: { name: "asc" },
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        total: names.length,
        names,
        fallback: usedFallback,
      }),
      { headers }
    );
  } catch (err) {
    console.log(err);

    return new Response(
      JSON.stringify({
        success: false,
        error: err.message,
      }),
      { status: 500, headers }
    );
  }
}

export async function options() {
  return new Response(null, {
    status: 204,
    headers,
  });
}