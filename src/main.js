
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

      <div class="service" data-prompt="ساعدني في كتابة بحث أكاديمي متكامل عن: ">
        📚 كتابة البحوث
      </div>

      <div class="service" data-prompt="ترجم النص التالي إلى اللغة العربية مع الحفاظ على المعنى: ">
        🌐 الترجمة
      </div>

      <div class="service" data-prompt="لخص النص التالي بشكل واضح ومنظم: ">
        📝 تلخيص النصوص
      </div>

      <div class="service" data-prompt="اشرح لي هذا الموضوع شرحاً مفصلاً ومبسطاً: ">
        🎓 شرح الدروس
      </div>
    </section>

    <section class="chat">
      <h2>المحادثة الذكية</h2>

      <div id="messages">
        أهلاً بك! كيف أستطيع مساعدتك؟
      </div>

      <form id="chat-form">
        <input id="question" placeholder="اكتب سؤالك هنا..." required>
        <button id="send-button" type="submit">إرسال</button>
      </form>
    </section>
  </main>
`

const input = document.querySelector('#question')
const messages = document.querySelector('#messages')
const form = document.querySelector('#chat-form')
const sendButton = document.querySelector('#send-button')

document.querySelectorAll('.service').forEach(service => {
  service.style.cursor = 'pointer'

  service.addEventListener('click', () => {
    input.value = service.dataset.prompt
    input.focus()
  })
})

form.addEventListener('submit', async (e) => {
  e.preventDefault()

  const question = input.value.trim()
  if (!question) return

  const userMessage = document.createElement('p')
  userMessage.textContent = '👤 أنت: ' + question
  messages.appendChild(userMessage)

  input.value = ''
  sendButton.disabled = true
  sendButton.textContent = 'جارٍ التفكير...'

  const loading = document.createElement('p')
  loading.textContent = '🤖 مساعد AI: جارٍ إعداد الإجابة...'
  messages.appendChild(loading)

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ message: question })
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'حدث خطأ أثناء الطلب.')
    }

    loading.textContent = '🤖 مساعد AI: ' + (data.reply || 'لم يصل رد.')

  } catch (error) {
    loading.textContent = '⚠️ ' + error.message

  } finally {
    sendButton.disabled = false
    sendButton.textContent = 'إرسال'
  }
})
