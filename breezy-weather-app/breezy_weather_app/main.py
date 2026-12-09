"""Breether — Application desktop Breezy Weather (Python + PyQt6)."""

from __future__ import annotations

import sys
from PyQt6.QtCore import Qt, QTimer, QRect, QRectF
from PyQt6.QtGui import QColor, QLinearGradient, QPen, QBrush, QFont, QPalette
from PyQt6.QtWidgets import (
    QApplication,
    QMainWindow,
    QWidget,
    QVBoxLayout,
    QHBoxLayout,
    QLabel,
    QScrollArea,
    QFrame,
    QComboBox,
    QPushButton,
    QSizePolicy,
)

from .weather_data import (
    City,
    CITIES,
    WeatherData,
    city_by_key,
    fetch_weather,
    condition_label,
)

# ----------------------------------------------------------------------------
# Palette Breezy Weather (extraite du fork Mountain-Cairn/breezy-weather-desktop)
# ----------------------------------------------------------------------------
COLORS = {
    "primary": "#205DAF",
    "onPrimary": "#FFFFFF",
    "primaryContainer": "#D6E3FF",
    "onPrimaryContainer": "#001B3F",
    "secondary": "#00677E",
    "onSecondary": "#FFFFFF",
    "secondaryContainer": "#B1EBFF",
    "tertiary": "#775A00",
    "onTertiary": "#FFFFFF",
    "tertiaryContainer": "#FFDF8E",
    "error": "#B3261E",
    "errorContainer": "#F9DEDC",
    "onErrorContainer": "#410E0B",
    "background": "#FDFBFF",
    "onBackground": "#1B1B1D",
    "surface": "#FDFBFF",
    "onSurface": "#1B1B1D",
    "surfaceVariant": "#DCE1FC",
    "onSurfaceVariant": "#49454F",
    "outline": "rgba(16, 0, 0, 0.04)",
    "shadow": "rgba(0, 0, 0, 0.12)",
}

# Dégradés de fond par condition météo (extraits du fork)
GRADIENTS = {
    "clear-day": ("#FFBA5E", "#FFF0E2"),
    "clear-night": ("#171D52", "#5E68BD"),
    "cloudy": ("#AFBCC7", "#EBEFF8"),
    "rain": ("#97B6D1", "#97A8D7"),
    "thunder": ("#C697D7", "#AB90DB"),
    "snow": ("#93A2AD", "#EDF2F6"),
    "fog": ("#A2C3FF", "#E7BEB0"),
    "haze": ("#FFDDA1", "#B5E8EF"),
    "wind": ("#96D0A3", "#E8F4EE"),
    "sleet": ("#B4D3ED", "#ADC3DE"),
    "hail": ("#DDF7FF", "#A0AFC1"),
    "default": ("#DCE1FC", "#FDFBFF"),
}


def gradient_for(condition: str, is_day: bool) -> tuple[str, str]:
    if condition == "clear":
        return GRADIENTS["clear-day" if is_day else "clear-night"]
    return GRADIENTS.get(condition, GRADIENTS["default"])


# ----------------------------------------------------------------------------
# Widget d'icône météo (dessin vectoriel simple)
# ----------------------------------------------------------------------------
class WeatherIconWidget(QWidget):
    def __init__(self, icon: str = "clear", size: int = 80, parent=None):
        super().__init__(parent)
        self.icon = icon
        self.setFixedSize(size, size)

    def set_icon(self, icon: str):
        self.icon = icon
        self.update()

    def paintEvent(self, event):
        from PyQt6.QtGui import QPainter, QPen, QBrush, QColor, QLinearGradient
        from PyQt6.QtCore import Qt, QPointF, QRectF

        p = QPainter(self)
        p.setRenderHint(QPainter.RenderHint.Antialiasing)
        w, h = self.width(), self.height()
        cx, cy = w / 2, h / 2

        if self.icon == "clear":
            # Soleil
            p.setBrush(QBrush(QColor("#FFD54F")))
            p.setPen(Qt.PenStyle.NoPen)
            p.drawEllipse(QRectF(cx - 20, cy - 20, 40, 40))
            p.setPen(QPen(QColor("#FFD54F"), 3))
            for i in range(8):
                import math
                a = math.radians(i * 45)
                x1 = cx + 24 * math.cos(a)
                y1 = cy + 24 * math.sin(a)
                x2 = cx + 36 * math.cos(a)
                y2 = cy + 36 * math.sin(a)
                p.drawLine(QPointF(x1, y1), QPointF(x2, y2))
        elif self.icon in ("cloudy", "partly"):
            p.setBrush(QBrush(QColor("#FFFFFF")))
            p.setPen(Qt.PenStyle.NoPen)
            p.drawEllipse(QRectF(cx - 25, cy - 10, 50, 30))
            p.drawEllipse(QRectF(cx - 15, cy - 25, 35, 30))
            p.drawEllipse(QRectF(cx + 5, cy - 15, 30, 25))
        elif self.icon == "rain":
            p.setBrush(QBrush(QColor("#FFFFFF")))
            p.setPen(Qt.PenStyle.NoPen)
            p.drawEllipse(QRectF(cx - 25, cy - 15, 50, 30))
            p.setPen(QPen(QColor("#4A90D9"), 2))
            for i in range(4):
                x = cx - 15 + i * 10
                p.drawLine(QPointF(x, cy + 5), QPointF(x - 3, cy + 20))
        elif self.icon == "snow":
            p.setBrush(QBrush(QColor("#FFFFFF")))
            p.setPen(Qt.PenStyle.NoPen)
            p.drawEllipse(QRectF(cx - 25, cy - 15, 50, 30))
            p.setPen(QPen(QColor("#FFFFFF"), 2))
            for i in range(4):
                x = cx - 15 + i * 10
                p.drawLine(QPointF(x, cy + 5), QPointF(x, cy + 20))
        elif self.icon == "thunder":
            p.setBrush(QBrush(QColor("#FFFFFF")))
            p.setPen(Qt.PenStyle.NoPen)
            p.drawEllipse(QRectF(cx - 25, cy - 15, 50, 30))
            p.setPen(QPen(QColor("#FFD700"), 2))
            p.drawLine(QPointF(cx - 5, cy + 5), QPointF(cx - 10, cy + 20))
            p.drawLine(QPointF(cx - 10, cy + 20), QPointF(cx, cy + 20))
            p.drawLine(QPointF(cx, cy + 20), QPointF(cx - 5, cy + 35))
        elif self.icon == "fog":
            p.setPen(QPen(QColor("#FFFFFF"), 3))
            for i in range(4):
                y = cy - 10 + i * 8
                p.drawLine(QPointF(cx - 25, y), QPointF(cx + 25, y))
        elif self.icon == "haze":
            p.setBrush(QBrush(QColor("#FFFFFF")))
            p.setPen(Qt.PenStyle.NoPen)
            p.drawEllipse(QRectF(cx - 20, cy - 10, 40, 20))
            p.setPen(QPen(QColor("#FFFFFF"), 2))
            for i in range(3):
                y = cy - 5 + i * 8
                p.drawLine(QPointF(cx - 20, y), QPointF(cx + 20, y))
        elif self.icon == "wind":
            p.setPen(QPen(QColor("#FFFFFF"), 2))
            for i in range(3):
                y = cy - 10 + i * 10
                p.drawLine(QPointF(cx - 25, y), QPointF(cx + 25, y))
        else:
            p.setBrush(QBrush(QColor("#FFFFFF")))
            p.setPen(Qt.PenStyle.NoPen)
            p.drawEllipse(QRectF(cx - 20, cy - 20, 40, 40))
        p.end()


# ----------------------------------------------------------------------------
# Carte Material (QFrame avec ombre et rayon)
# ----------------------------------------------------------------------------
class MaterialCard(QFrame):
    def __init__(self, parent=None, radius: int = 16, elevation: int = 2):
        super().__init__(parent)
        self.radius = radius
        self.elevation = elevation
        self.setFrameShape(QFrame.Shape.NoFrame)
        self.setStyleSheet(f"""
            MaterialCard {{
                background-color: #FDFBFF;
                border-radius: {radius}px;
                border: 1px solid rgba(16, 0, 0, 0.04);
            }}
        """)


# ----------------------------------------------------------------------------
# Hero avec fond dégradé et température géante
# ----------------------------------------------------------------------------
class HeroWidget(QWidget):
    def __init__(self, parent=None):
        super().__init__(parent)
        self.condition = "cloudy"
        self.is_day = True
        self.data = None
        self.setMinimumHeight(320)
        self.setSizePolicy(QSizePolicy.Policy.Expanding, QSizePolicy.Policy.Fixed)

    def set_data(self, data: WeatherData, condition: str, is_day: bool):
        self.data = data
        self.condition = condition
        self.is_day = is_day
        self.update()

    def paintEvent(self, event):
        from PyQt6.QtGui import QPainter, QLinearGradient, QColor, QPen
        from PyQt6.QtCore import Qt, QRectF

        p = QPainter(self)
        p.setRenderHint(QPainter.RenderHint.Antialiasing)
        w, h = self.width(), self.height()

        # Dégradé de fond
        c1, c2 = gradient_for(self.condition, self.is_day)
        grad = QLinearGradient(0, 0, 0, h)
        grad.setColorAt(0, QColor(c1))
        grad.setColorAt(1, QColor(c2))
        p.fillRect(QRect(0, 0, w, h), grad)

        # Texte
        if self.data is None:
            p.end()
            return

        d = self.data
        text_color = QColor("#FFFFFF") if not self.is_day or self.condition in ("thunder",) else QColor("#1B1B1D")

        p.setPen(QPen(text_color))

        # Ville
        font = QFont("Roboto", 20, QFont.Weight.Medium)
        p.setFont(font)
        p.drawText(QRectF(0, 20, w, 30), Qt.AlignmentFlag.AlignHCenter, f"{d.name}, {d.country}")

        # Condition
        font = QFont("Roboto", 18, QFont.Weight.Normal)
        p.setFont(font)
        p.drawText(QRectF(0, 50, w, 25), Qt.AlignmentFlag.AlignHCenter, condition_label(self.condition))

        # Température géante
        font = QFont("Roboto", 96, QFont.Weight.Bold)
        p.setFont(font)
        p.drawText(QRectF(0, 80, w, 120), Qt.AlignmentFlag.AlignHCenter | Qt.AlignmentFlag.AlignVCenter,
                   f"{d.temp}°")

        # Ressenti
        font = QFont("Roboto", 14, QFont.Weight.Medium)
        p.setFont(font)
        p.drawText(QRectF(0, 210, w, 20), Qt.AlignmentFlag.AlignHCenter, f"Feels like {d.feels_like}°")

        # Range
        font = QFont("Roboto", 16, QFont.Weight.Normal)
        p.setFont(font)
        p.drawText(QRectF(0, 235, w, 20), Qt.AlignmentFlag.AlignHCenter,
                   f"Day {d.temp_max}° • Night {d.temp_min}°")

        # Heure de mise à jour
        font = QFont("Roboto", 12, QFont.Weight.Normal)
        p.setFont(font)
        p.drawText(QRectF(16, 10, w - 32, 16), Qt.AlignmentFlag.AlignLeft, f"Updated {d.updated}")

        p.end()


# ----------------------------------------------------------------------------
# Fenêtre principale
# ----------------------------------------------------------------------------
class MainWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Breether — Breezy Weather")
        self.resize(420, 800)

        self.city_key = "paris"
        self.dark_mode = False

        # Widget central avec scroll
        central = QWidget()
        self.setCentralWidget(central)
        main_layout = QVBoxLayout(central)
        main_layout.setContentsMargins(0, 0, 0, 0)
        main_layout.setSpacing(0)

        # Scroll area
        scroll = QScrollArea()
        scroll.setWidgetResizable(True)
        scroll.setFrameShape(QFrame.Shape.NoFrame)
        scroll.setHorizontalScrollBarPolicy(Qt.ScrollBarPolicy.ScrollBarAlwaysOff)
        main_layout.addWidget(scroll)

        # Conteneur de scroll
        self.scroll_content = QWidget()
        self.scroll_layout = QVBoxLayout(self.scroll_content)
        self.scroll_layout.setContentsMargins(0, 0, 0, 16)
        self.scroll_layout.setSpacing(8)
        scroll.setWidget(self.scroll_content)

        # Hero
        self.hero = HeroWidget()
        self.scroll_layout.addWidget(self.hero)

        # Barre d'infos rapides
        self.quick_info = self._create_quick_info()
        self.scroll_layout.addWidget(self.quick_info)

        # Cartes
        self.alert_card = None
        self.daily_card = self._create_card("Daily forecast")
        self.hourly_card = self._create_card("Hourly forecast")
        self.precip_card = self._create_card("Precipitation")
        self.aqi_card = self._create_card("Air quality")
        self.pollen_card = self._create_card("Pollen")
        self.sun_card = self._create_card("Sun & moon")
        self.details_card = self._create_card("Details")

        for card in [self.daily_card, self.hourly_card, self.precip_card,
                     self.aqi_card, self.pollen_card, self.sun_card, self.details_card]:
            self.scroll_layout.addWidget(card)

        # Charger les données
        self.load_weather()

        # Timer de rafraîchissement (toutes les 10 min)
        self.refresh_timer = QTimer(self)
        self.refresh_timer.timeout.connect(self.load_weather)
        self.refresh_timer.start(600_000)

    def _create_card(self, title: str) -> MaterialCard:
        card = MaterialCard()
        card.setMinimumHeight(80)
        layout = QVBoxLayout(card)
        layout.setContentsMargins(16, 16, 16, 16)
        layout.setSpacing(8)

        title_label = QLabel(title)
        title_label.setStyleSheet("font-size: 16px; font-weight: 600; color: #1B1B1D;")
        layout.addWidget(title_label)

        # Contenu placeholder
        content = QLabel("—")
        content.setStyleSheet("font-size: 14px; color: #666666;")
        layout.addWidget(content)

        return card

    def _create_quick_info(self) -> QWidget:
        container = QWidget()
        layout = QHBoxLayout(container)
        layout.setContentsMargins(16, 8, 16, 8)
        layout.setSpacing(8)

        for label in ["Feels like", "Wind", "UV index", "Humidity"]:
            card = MaterialCard(radius=12, elevation=1)
            cl = QVBoxLayout(card)
            cl.setContentsMargins(12, 8, 12, 8)
            cl.setSpacing(2)
            lbl = QLabel(label)
            lbl.setStyleSheet("font-size: 12px; color: #666666;")
            val = QLabel("—")
            val.setStyleSheet("font-size: 16px; font-weight: 700; color: #1B1B1D;")
            cl.addWidget(lbl)
            cl.addWidget(val)
            layout.addWidget(card)

        return container

    def load_weather(self):
        try:
            city = city_by_key(self.city_key)
            data = fetch_weather(city)
            is_day = True  # simplification
            self.hero.set_data(data, data.condition, is_day)
        except Exception as e:
            print(f"Erreur lors du chargement : {e}")


def main():
    app = QApplication(sys.argv)
    app.setStyle("Fusion")
    window = MainWindow()
    window.show()
    sys.exit(app.exec())


if __name__ == "__main__":
    main()
