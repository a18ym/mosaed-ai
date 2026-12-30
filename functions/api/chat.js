export async function onRequestPost({ request, env }) {
  try {
    if (!env.AI) {
      throw new Error("ربط الذكاء الاصطناعي AI غير موجود.");
    }

    const { message } = await request.json();

    if (!message || typeof message !== "string") {
      return Response.json(
        { error: "يرجى كتابة سؤالك." },
        { status: 400 }
      );
    }

    const result = await env.AI.run(
      "@cf/google/gemma-4-26b-a4b-it",
      {
        messages: [
          {
            role: "system",
            content: "أنت مساعد أكاديمي متخصص بالدراسة والبحوث. أجب باللغة العربية بوضوح، وساعد في الشرح والتلخيص والترجمة."
          },
          {
            role: "user",
            content: message
          }
        ],
        max_completion_tokens: 1024,
        chat_template_kwargs: {
          enable_thinking: false
        }
      }
    );

    const answer =
      result?.choices?.[0]?.message?.content ||
      result?.response ||
      result?.result?.choices?.[0]?.message?.content;

    if (!answer) {
      return Response.json({
        error: "شكل الاستجابة غير متوقع: " + JSON.stringify(result)
      }, { status: 500 });
    }

    return Response.json({
      reply: answer
    });

  } catch (error) {
    return Response.json(
      {
        error: String(error?.message || error)
      },
      { status: 500 }
    );
  }
}
