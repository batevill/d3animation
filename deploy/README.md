# Serverga Joylashtirish (VPS Production Deploy)

Ushbu qo‘llanma **Online WebView / TWA APK** uchun backend va veb-serverni VPS ga bir marta o‘rnatish hamda keyinchalik doimiy yangilanishlarni `vois/` va `voicebank/` larni qayta yuklamasdan chiqarish tartibini beradi.

---

## 1. VPS Talablari
- Ubuntu 22.04 / 24.04 (2+ vCPU, 2–4 GB RAM, kamida 10 GB bo‘sh disk)
- Node.js 20+, Python 3.10+, `ffmpeg`, `nginx`, `certbot` (`python3-certbot-nginx`)
- Python paketlari (faqat `make_intro.py` da yangi son/ibora kerak bo‘lsa): `edge-tts`

```bash
sudo apt update && sudo apt install -y nginx certbot python3-certbot-nginx ffmpeg python3-pip git rsync
```

---

## 2. Loyiha va Tayyor Ovoz Banklarini Serverga Chiqarish (1 Marta)

1. Serverda loyihani `/opt/d3animation` ga klonlang va bog‘liqliklarni o‘rnating:
   ```bash
   sudo mkdir -p /opt/d3animation
   sudo chown -R "$USER:$USER" /opt/d3animation
   git clone <YOUR_REPO_URL> /opt/d3animation
   cd /opt/d3animation
   npm ci --omit=dev
   npm run build
   ```

2. O‘zingizdagi tayyor ~640 MB ovoz banklarini **bir marta** serverga ko‘chiring (`.gitignore` da bo‘lgani uchun git bilan bormaydi):
   ```bash
   rsync -avz --progress vois/ <USER>@<SERVER_IP>:/opt/d3animation/vois/
   rsync -avz --progress projects/kids-quiz/voicebank/ <USER>@<SERVER_IP>:/opt/d3animation/projects/kids-quiz/voicebank/
   rsync -avz --progress projects/math-quiz/voicebank/ <USER>@<SERVER_IP>:/opt/d3animation/projects/math-quiz/voicebank/
   rsync -avz --progress projects/counting-train/phrases/ <USER>@<SERVER_IP>:/opt/d3animation/projects/counting-train/phrases/
   rsync -avz --progress projects/spot-difference/assets/ <USER>@<SERVER_IP>:/opt/d3animation/projects/spot-difference/assets/
   rsync -avz --progress projects/kids-quiz/assets/ <USER>@<SERVER_IP>:/opt/d3animation/projects/kids-quiz/assets/
   rsync -avz --progress projects/counting-train/assets/ <USER>@<SERVER_IP>:/opt/d3animation/projects/counting-train/assets/
   ```

---

## 3. Systemd Xizmati va HTTPS (Nginx + SSL)

1. `deploy/d3animation.service` ichidagi `VITE_ALLOWED_HOSTS=studio.example.com` ni o‘z domeningizga almashtirib o‘rnating:
   ```bash
   sudo chown -R www-data:www-data /opt/d3animation
   sudo cp /opt/d3animation/deploy/d3animation.service /etc/systemd/system/d3animation.service
   sudo systemctl daemon-reload
   sudo systemctl enable --now d3animation
   curl -s http://127.0.0.1:5173/api/health
   ```

2. `deploy/nginx.conf` ichidagi `studio.example.com` ni o‘z domeningizga almashtirib Nginx ga qo‘ying va SSL oling:
   ```bash
   sudo cp /opt/d3animation/deploy/nginx.conf /etc/nginx/sites-available/d3animation
   sudo ln -sf /etc/nginx/sites-available/d3animation /etc/nginx/sites-enabled/d3animation
   sudo nginx -t && sudo systemctl reload nginx
   sudo certbot --nginx -d <YOUR_DOMAIN>
   ```

3. Firewall:
   ```bash
   sudo ufw allow 'Nginx Full'
   ```

---

## 4. Doimiy Yangilanish Chiqarish (1 Buyruq)

Kod, hayvon, meva yoki dizayn o‘zgartirilgandan keyin serverda:
```bash
bash /opt/d3animation/deploy/deploy.sh
```
Bu skript `vois/` va `voicebank/` larga tegmasdan faqat yangi kodni tortadi, `vite build` qiladi va `d3animation` xizmatini qayta ishga tushiradi. Barcha TV va telefon APK larda darhol yangi versiya ko‘rinadi!
