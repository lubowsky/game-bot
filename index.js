require('dotenv').config()
const TelegramApi = require('node-telegram-bot-api')
const { gameOptions, againOptions } = require('./options.js')

const chats = {}

// Универсальная функция безопасной отправки сообщений
const safeSendMessage = async (chatId, text, options = {}) => {
    try {
        return await bot.sendMessage(chatId, text, options)
    } catch (err) {
        if (err.code === 'ETELEGRAM' && err.response?.body?.error_code === 429) {
            const retryAfter = err.response.body.parameters?.retry_after || 5
            console.warn(`⚠️ Rate limit: жду ${retryAfter} сек...`)
            await new Promise(res => setTimeout(res, retryAfter * 1000))
            return safeSendMessage(chatId, text, options) // пробуем снова
        } else {
            console.error('Ошибка при отправке сообщения:', err.message)
        }
    }
}

const bot = new TelegramApi(process.env.BOT_TOKEN, { polling: true })

const startGame = async (chatId) => {
    await bot.sendMessage(chatId, 'Сейчас я загадаю цифру от 0 до 9, а ты должен её угадать!')
    const randomNumber = Math.floor(Math.random()*10)
    chats[chatId] = randomNumber
    await bot.sendMessage(chatId, 'Отгадай!', gameOptions)
}

const start = () => {
    bot.setMyCommands([
        { command: '/start', description: 'Начальное приветствие'},
        { command: '/info', description: 'Инфо о пользователе'},
        { command: '/game', description: 'Игра "Угадай число"'},
    ])

    bot.on('message', async msg => {
        const text = msg.text
        const chatId = msg.chat.id

        if(text === '/start') {
            await bot.sendSticker(chatId, 'https://tlgrm.ru/_/stickers/85b/9a3/85b9a330-80ac-4e5d-a7b7-d63f5fab2e6b/2.webp')
            return bot.sendMessage(chatId, `Рада с тобой встретиться, ${msg.from.first_name}!`)
        }
        
        if(text === '/info') {
            return bot.sendMessage(chatId, `Тебя зовут, ${msg.from.first_name}!`)
        }
        if(text === '/game') {
            return startGame(chatId)
        }


        return bot.sendMessage(chatId, 'Я не понял, повторите, пожалуйста!')
        
    })

    bot.on('callback_query', async msg => {
        const data = msg.data
        const chatId = msg.message.chat.id
        if(data === '/again') {
            return startGame(chatId)
        }
        if(data == chats[chatId]) {
            return bot.sendMessage(chatId, 'Ты угадал!', againOptions)
        } else return bot.sendMessage(chatId, `Ты не угадал, бот загадал цифру ${chats[chatId]}`, againOptions)
    })
}

start()
