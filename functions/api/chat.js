
export async function onRequestPost({ request, env }) {
  try {
    if (!env.OPENAI_API_KEY) {
      return Response.json(
        { error: "مفتاح الذكاء الاصطناعي غير مضاف بعد." },
        { status: 500 }
      )
    }

    const { message } = await request.json()

    if (!message || typeof message !== "string") {
      return Response.json(
        { error: "يرجى كتابة سؤالك." },
        { status: 400 }
      )
    }

    const response = await fetch(
      "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: env.OPENAI_MODEL || "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: "أنت مساعد أكاديمي متخصص في الدراسة والبحوث. أجب باللغة العربية بوضوح، وساعد في الشرح والتلخيص والترجمة."
            },
            { role: "user", content: message }
          ]
        })
      }
    )

    const data = await response.json()

    if (!response.ok) {
      return Response.json(
        { error: "تعذر الحصول على إجابة من خدمة الذكاء الاصطناعي." },
        { status: response.status }
      )
    }

    return Response.json({
      reply: data.choices?.[0]?.message?.content || "لم يصل رد."
    })
  } catch {
    return Response.json(
      { error: "حدث خطأ أثناء معالجة طلبك." },
      { status: 500 }
    )
  }
}
