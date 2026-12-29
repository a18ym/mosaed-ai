
import './style.css'

const app = document.querySelector('#app')

app.innerHTML = `
  <main class="container" dir="rtl">
    <header>
      <h1>مساعد AI</h1>
      <p>مساعدك الذكي للدراسة والبحوث</p>
    </header>

    <section class="services">
      <h2>ماذا تريد أن تفعل اليوم؟</h2>
      <div class="service">📚 كتابة البحوث</div>
      <div class="service">🌐 الترجمة</div>
      <div class="service">📝 تلخيص النصوص</div>
      <div class="service">🎓 شرح الدروس</div>
    </section>

    <section class="chat">
      <h2>المحادثة الذكية</h2>
      <div id="messages">مرحباً بك! كيف أستطيع مساعدتك؟</div>
      <form id="chat-form">
        <input id="question" placeholder="اكتب سؤالك هنا..." required>
        <button type="submit">إرسال</button>
      </form>
    </section>
  </main>
`

document.querySelector('#chat-form').addEventListener('submit', async (e) => {
  e.preventDefault()
  const input = document.querySelector('#question')
  const messages = document.querySelector('#messages')
  const question = input.value.trim()
  if (!question) return

  messages.textContent = 'جارٍ إرسال سؤالك...'
  input.value = ''

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: question })
    })
    const data = await response.json()
    messages.textContent = data.reply || data.error || 'لم يصل رد.'
  } catch {
    messages.textContent = 'تعذر الاتصال. حاول مرة أخرى.'
  }
})
