import prisma from "../db.server";

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function loader() {
  const names = await prisma.babyName.findMany({
    select: {
      gender: true,
      startingAlphabet: true,
      meaning: true,
      origin: true,
      religion: true,
      numerologyNumber: true, // ✅ added
    },
  });

  const unique = (arr) => [...new Set(arr.filter(Boolean))].sort();

  return new Response(
    JSON.stringify({
      success: true,
      gender: unique(names.map((x) => x.gender)),
      alphabet: unique(names.map((x) => x.startingAlphabet)),
      meaning: unique(names.map((x) => x.meaning)),
      origin: unique(names.map((x) => x.origin)),
      religion: unique(names.map((x) => x.religion)),
      numerologyNumber: unique(names.map((x) => x.numerologyNumber)), // ✅ added
    }),
    {
      headers,
    }
  );
}

export async function options() {
  return new Response(null, {
    status: 204,
    headers,
  });
}