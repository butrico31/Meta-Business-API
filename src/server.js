// server.js
const express = require('express');
const axios = require('axios');
const querystring = require('querystring');
const { access } = require('fs');
require('dotenv').config();

const app = express();
app.use(express.json());

const clientId = '1619830282029000';
const clientSecret = 'e62adb19f3af29f652ddc8d42b255201';
const redirectUri = 'http://localhost:3000/callback';

let accessToken = null;

// 2️⃣ Iniciar Auth
app.get('/auth', (req, res) => {
  const authUrl = `https://www.facebook.com/v20.0/dialog/oauth?client_id=${clientId}&redirect_uri=${redirectUri}&scope=business_management`;
  res.redirect(authUrl);
});

// 3️⃣ Callback do OAuth
app.get('/callback', async (req, res) => {
  const code = req.query.code;

  try {
    const tokenRes = await axios.get('https://graph.facebook.com/v20.0/oauth/access_token', {
      params: {
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        code,
      },
    });

    // Access Token curto
    const shortLivedToken = tokenRes.data.access_token;
    

    // Trocar por token longo
    const longLivedRes = await axios.get('https://graph.facebook.com/v20.0/oauth/access_token', {
      params: {
        grant_type: 'fb_exchange_token',
        client_id: clientId,
        client_secret: clientSecret,
        fb_exchange_token: shortLivedToken,
      },
    });
    
    accessToken = longLivedRes.data.access_token;
    

    res.send(`
      <html>
        <head><title>Meta OAuth</title></head>
        <body>
          <h2>Autenticado com sucesso!</h2>
          <form action="/create-business" method="POST">
            <label>Email do usuário a convidar:</label>
            <input type="email" name="email" required />
            <button type="submit">Criar Business e Convidar</button>
          </form>
        </body>
      </html>
    `);
  } catch (err) {
    console.error(err.response?.data || err);
    res.send('Erro na autenticação.');
  }
});

// 4️⃣ Criar Business Manager e convidar usuário como admin
app.post('/create-business', express.urlencoded({ extended: true }), async (req, res) => {
  try {
    const email = req.body.email;

    // Criar Business Manager
    const response = await axios.get('https://graph.facebook.com/v20.0/me/businesses', {
      params: { access_token: accessToken },
    });

    

    // Convidar usuário como ADMIN
    await axios.post(
      `https://graph.facebook.com/v20.0/${response.data.data[req.body.business].id}/business_users`,
      querystring.stringify({
        email,
        role: 'ADMIN',
      }),
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        params: { access_token: accessToken },
      }
    );

    res.send(`<h2>Business criado e convite enviado para ${email}</h2>`);
  } catch (err) {
    console.error(err.response?.data || err);
    res.status(500).send('<h2>Erro ao criar business ou adicionar usuário</h2>');
  }
});

app.listen(3000, () => console.log('Servidor rodando em http://localhost:3000'));
