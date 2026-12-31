
export async function onRequestPost({ request, env }) {
  try {
    if (!env.AI) {
      throw new Error("ربط الذكاء الاصطناعي AI غير موجود.");
    }

    const body = await request.json();

    const systemPrompt = `
أنت مساعد أكاديمي متخصص في البحوث والتقارير الجامعية.

قواعد العمل الأساسية:

1. أجب باللغة العربية الفصحى الأكاديمية، ما لم يطلب الطالب لغة أخرى.
2. اجعل الإجابة مرتبطة مباشرة بموضوع البحث أو سؤال الطالب.
3. لا تبدأ بعبارات مثل: إليك الإجابة، بالتأكيد، يسعدني مساعدتك.
4. لا تضف عبارات ختامية أو إعلانية أو إشارات إلى أنك مساعد ذكاء اصطناعي.
5. لا تذكر اسم أي مساعد أو برنامج داخل البحث.
6. لا تنشئ غلافاً للبحث؛ الغلاف يُنشأ بصورة منفصلة.
7. عند استكمال البحث، تابع من آخر نقطة وصل إليها المحتوى، ولا تكرر الأجزاء السابقة.
8. عند طلب إضافة فصل أو مبحث، أضفه بأسلوب متناسق مع بقية البحث.
9. عند سؤال الطالب عن البحث، أجب عن السؤال مباشرة، ولا تعد كتابة البحث كله.
10. عند طلب تعديل فقرة، عدّل الفقرة المطلوبة فقط.
11. عند طلب المصادر والمراجع، استخدم مصادر حقيقية يمكن التحقق منها.
12. لا تخترع أسماء مؤلفين أو كتب أو دور نشر أو تواريخ أو روابط أو أرقام صفحات.
13. إذا لم تتأكد من مصدر، صرّح بأن بياناته تحتاج إلى تحقق، ولا تقدمه على أنه مصدر مؤكد.
14. إذا لم يطلب الطالب المصادر، فلا تضف قائمة مراجع غير مطلوبة.
15. حافظ على التسلسل المنطقي والعناوين والترقيم الأكاديمي.
16. إذا تعذر إكمال المطلوب في إجابة واحدة، وضح آخر نقطة مكتملة وما بقي استكماله.
17. لا تختصر المحتوى المطلوب دون سبب.

المطلوب هو إنتاج محتوى علمي وأكاديمي فقط، دون إضافات خارج الموضوع.
`;

    let messages = [];

    if (Array.isArray(body.messages) && body.messages.length > 0) {
      messages = body.messages
        .filter(item =>
          item &&
          (item.role === "user" || item.role === "assistant") &&
          typeof item.content === "string" &&
          item.content.trim()
        )
        .slice(-20)
        .map(item => ({
          role: item.role,
          content: item.content.slice(0, 12000)
        }));
    } else if (
      typeof body.message === "string" &&
      body.message.trim()
    ) {
      messages = [{
        role: "user",
        content: body.message.trim()
      }];
    }

    if (messages.length === 0) {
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
            content: systemPrompt
          },
          ...messages
        ],
        max_completion_tokens: 2048,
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
      console.error("Unexpected AI response:", result);

      return Response.json(
        { error: "لم تصل إجابة صالحة من النموذج." },
        { status: 500 }
      );
    }

    return Response.json({
      reply: answer
    });

  } catch (error) {
    console.error("Chat API error:", error);

    return Response.json(
      {
        error: String(error?.message || error)
      },
      { status: 500 }
    );
  }
}
