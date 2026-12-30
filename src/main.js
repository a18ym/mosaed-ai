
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
      <div class="service" data-prompt="ساعدني في كتابة بحث أكاديمي عن: ">📚 كتابة البحوث</div>
      <div class="service" data-prompt="ترجم النص التالي إلى العربية: ">🌐 الترجمة</div>
      <div class="service" data-prompt="لخص النص التالي بشكل واضح: ">📝 تلخيص النصوص</div>
      <div class="service" data-prompt="اشرح لي هذا الموضوع بالتفصيل: ">🎓 شرح الدروس</div>
    </section>

    <section class="chat">
      <div class="chat-header">
        <h2>المحادثة الذكية</h2>
        <button id="clear-chat" type="button">مسح المحادثة</button>
      </div>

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
const clearButton = document.querySelector('#clear-chat')

document.querySelectorAll('.service').forEach(service => {
  service.addEventListener('click', () => {
    input.value = service.dataset.prompt
    input.focus()
  })
})

clearButton.addEventListener('click', () => {
  messages.textContent = 'بدأنا محادثة جديدة! كيف أستطيع مساعدتك؟'
})

form.addEventListener('submit', async (e) => {
  e.preventDefault()

  const question = input.value.trim()
  if (!question || sendButton.disabled) return

  const userMessage = document.createElement('p')
  userMessage.textContent = '👤 أنت: ' + question
  messages.appendChild(userMessage)

  input.value = ''
  sendButton.disabled = true
  sendButton.textContent = 'جارٍ التفكير...'

  const answerBox = document.createElement('div')
  const answerText = document.createElement('p')
  answerText.textContent = '🤖 مساعد AI: جارٍ إعداد الإجابة...'

  answerBox.appendChild(answerText)
  messages.appendChild(answerBox)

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

    const answer = data.reply || 'لم يصل رد.'
    answerText.textContent = '🤖 مساعد AI: ' + answer

    if (data.reply) {
      const copyButton = document.createElement('button')
      copyButton.type = 'button'
      copyButton.textContent = '📋 نسخ الإجابة'

      copyButton.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(answer)
          copyButton.textContent = '✓ تم النسخ'
        } catch {
          copyButton.textContent = 'تعذر النسخ'
        }
      })

      answerBox.appendChild(copyButton)
    }

  } catch (error) {
    answerText.textContent = '⚠️ ' + error.message

  } finally {
    sendButton.disabled = false
    sendButton.textContent = 'إرسال'
  }
})
