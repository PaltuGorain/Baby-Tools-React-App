import prisma from "../db.server";

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function loader() {
  return new Response(null, {
    status: 204,
    headers,
  });
}

export async function action({ request }) {
  const formData = await request.formData();

  const childName = formData.get("childName");
  const dob = formData.get("dob");
  const gender = formData.get("gender");

  if (!dob) {
    return new Response(
      JSON.stringify({
        success: false,
        message: "Date of Birth is required.",
      }),
      { status: 400, headers }
    );
  }

  const birthDate = new Date(dob);

  const vaccines = await prisma.vaccineSchedule.findMany({
    orderBy: {
      dueDays: "asc",
    },
  });

  const result = vaccines.map((item) => {
    const dueDate = new Date(birthDate);
    dueDate.setDate(dueDate.getDate() + item.dueDays);

    return {
      id: item.id,
      category: item.category,
      vaccineName: item.vaccineName,
      dueDays: item.dueDays,
      dueDate,
    };
  });

  return new Response(
    JSON.stringify({
      success: true,
      childName,
      gender,
      dob,
      vaccines: result,
    }),
    { headers }
  );
}