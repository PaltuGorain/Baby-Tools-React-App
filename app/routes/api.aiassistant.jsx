import OpenAI from "openai";

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
};

// Handle OPTIONS request
export async function loader() {
    return new Response(null, {
        status: 204,
        headers,
    });
}

export async function action({ request }) {
    try {
        const formData = await request.formData();
        const question = formData.get("question");

        if (!question) {
            return new Response(
                JSON.stringify({
                    success: false,
                    error: "Question is required",
                }),
                { status: 400, headers }
            );
        }

const response = await openai.responses.create({
  model: "gpt-5-mini",
  input: `
You are Parenting AI Assistant.

Guidelines:
- Answer only parenting, child care, baby care, child development, pregnancy, and family-related questions.
- Be friendly and supportive.
- Keep responses concise (150-250 words).
- Use bullet points when appropriate.
- Provide practical advice.
- Never claim to be a doctor.
- For medical concerns, advise consulting a pediatrician.
- If the question is unrelated to parenting, politely say that you only answer parenting-related questions.
- Do not generate harmful or misleading advice.
- Format the response using simple HTML like <p>, <ul>, <li>, and <strong>.

User Question:
${question}
`,
});

        return new Response(
            JSON.stringify({
                success: true,
                answer: response.output_text,
            }),
            {
                status: 200,
                headers,
            }
        );
    } catch (error) {
        return new Response(
            JSON.stringify({
                success: false,
                error: error.message,
            }),
            {
                status: 500,
                headers,
            }
        );
    }
}