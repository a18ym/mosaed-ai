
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

const STORAGE_KEY = 'mosaed_ai_chat_history'

let history = []

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
  if (Array.isArray(saved)) history = saved
} catch {
  history = []
}

function saveHistory() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history))
}

function renderHistory() {
  messages.replaceChildren()

  if (history.length === 0) {
    messages.textContent = 'أهلاً بك! كيف أستطيع مساعدتك؟'
    return
  }

  history.forEach(item => {
    const box = document.createElement('div')
    const text = document.createElement('p')
    text.textContent = item.role === 'user'
      ? '👤 أنت: ' + item.text
      : '🤖 مساعد AI: ' + item.text

    box.appendChild(text)

    if (item.role === 'assistant') {
      const copyButton = document.createElement('button')
      copyButton.type = 'button'
      copyButton.textContent = '📋 نسخ الإجابة'

      copyButton.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(item.text)
          copyButton.textContent = '✓ تم النسخ'
        } catch {
          copyButton.textContent = 'تعذر النسخ'
        }
      })

      box.appendChild(copyButton)
    }

    messages.appendChild(box)
  })
}

renderHistory()

document.querySelectorAll('.service').forEach(service => {
  service.addEventListener('click', () => {
    input.value = service.dataset.prompt
    input.focus()
  })
})

clearButton.addEventListener('click', () => {
  if (sendButton.disabled) return

  history = []
  saveHistory()
  renderHistory()
})

form.addEventListener('submit', async (e) => {
  e.preventDefault()

  const question = input.value.trim()
  if (!question || sendButton.disabled) return

  history.push({
    role: 'user',
    text: question
  })

  saveHistory()
  renderHistory()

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

    const answer = data.reply || 'لم يصل رد.'

    history.push({
      role: 'assistant',
      text: answer
    })

    saveHistory()
    renderHistory()

  } catch (error) {
    history.push({
      role: 'assistant',
      text: '⚠️ ' + error.message
    })

    saveHistory()
    renderHistory()

  } finally {
    sendButton.disabled = false
    sendButton.textContent = 'إرسال'
  }
})
