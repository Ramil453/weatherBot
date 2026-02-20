const { Telegraf, Markup } = require('telegraf')
const axios = require('axios')
const express = require('express')

const BOT_TOKEN = process.env.BOT_TOKEN || '8533840787:AAFSrL_KiePNBh4ILq8ngNORR9mpYSPoL4s'
const PORT = process.env.PORT || 3000 // Render сам задаст порт

const bot = new Telegraf(BOT_TOKEN)

bot.start(ctx => {
	ctx.reply('Напишите населенный пункт, в котором хотите узнать погоду')
})

let userMessage = ''

bot.on('text', async ctx => {
	userMessage = ctx.message.text
	const coords = await getCity(userMessage)

	try {
		const weatherAPIUrl = `https://api.open-meteo.com/v1/forecast?latitude=${coords[1]}&longitude=${coords[0]}&current_weather=true`
		const response = await axios.get(weatherAPIUrl)
		const current = response.data.current_weather
		ctx.reply(`На данный момент по местоположению ${userMessage} ${current.temperature} °C`)
	}
	catch(error) {
		console.error(error, 'Ошибка')
	}
})

async function getCity(cityName) {
	const API_KEY = '6cdc708a-25ed-4c94-98b3-977a43dc5734'
	const API_URL = `https://geocode-maps.yandex.ru/1.x/?apikey=${API_KEY}&geocode=${cityName}&format=json`
	try {
		const response = await axios.get(API_URL);
		const feature = response.data.response.GeoObjectCollection.featureMember[0].GeoObject.Point.pos.split(' ')
		return feature;
	}
	catch(error) {
		console.error(error, 'Ошибка')
		return null;
	}
}

// --- Создание Express сервера ---
// Это нужно, чтобы Render знал, что приложение "живое"
const app = express()

// Простой маршрут для проверки
app.get('/', (req, res) => {
	res.send('Бот работает! Отправь команду /start в Telegram.')
})

// Маршрут для health check (Render иногда проверяет)
app.get('/health', (req, res) => {
	res.status(200).send('OK')
})

// Запускаем HTTP сервер
app.listen(PORT, () => {
	console.log(`Сервер запущен на порту ${PORT}`)
	// Запускаем бота в режиме long polling
	bot.launch()
	console.log('Бот запущен и слушает команды...')
})

// --- Graceful shutdown ---
process.once('SIGINT', () => {
	bot.stop('SIGINT')
	console.log('Бот остановлен (SIGINT)')
	process.exit(0)
})
process.once('SIGTERM', () => {
	bot.stop('SIGTERM')
	console.log('Бот остановлен (SIGTERM)')
	process.exit(0)
})
