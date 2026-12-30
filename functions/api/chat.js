export async function onRequestPost({ request, env }) {
  try {
    if (!env.AI) {
      return Response.json(
        { error: "خدمة الذكاء الاصطناعي غير مربوطة." },
        { status: 500 }
      );
    }

    const { message } = await request.json();

    if (!message || typeof message !== "string") {
      return Response.json(
        { error: "يرجى كتابة سؤالك." },
        { status: 400 }
      );
    }

    const result = await env.AI.run(
      "@cf/meta/llama-3.1-8b-instruct",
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
        max_tokens: 1024
      }
    );

    return Response.json({
      reply: result.response || "لم يصل رد."
    });

  } catch (error) {
    return Response.json(
      { error: String(error?.message || error) }
      { status: 500 }
    );
  }
}
