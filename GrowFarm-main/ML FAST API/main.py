import io
import os
import pickle
import re

import pandas as pd
import requests
import torch
from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from torchvision import transforms

from utils.disease import disease_dic
from utils.fertilizer import fertilizer_dic
from utils.model import ResNet9

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

disease_classes = [
    'Apple___Apple_scab',
    'Apple___Black_rot',
    'Apple___Cedar_apple_rust',
    'Apple___healthy',
    'Blueberry___healthy',
    'Cherry_(including_sour)___Powdery_mildew',
    'Cherry_(including_sour)___healthy',
    'Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot',
    'Corn_(maize)___Common_rust_',
    'Corn_(maize)___Northern_Leaf_Blight',
    'Corn_(maize)___healthy',
    'Grape___Black_rot',
    'Grape___Esca_(Black_Measles)',
    'Grape___Leaf_blight_(Isariopsis_Leaf_Spot)',
    'Grape___healthy',
    'Orange___Haunglongbing_(Citrus_greening)',
    'Peach___Bacterial_spot',
    'Peach___healthy',
    'Pepper,_bell___Bacterial_spot',
    'Pepper,_bell___healthy',
    'Potato___Early_blight',
    'Potato___Late_blight',
    'Potato___healthy',
    'Raspberry___healthy',
    'Soybean___healthy',
    'Squash___Powdery_mildew',
    'Strawberry___Leaf_scorch',
    'Strawberry___healthy',
    'Tomato___Bacterial_spot',
    'Tomato___Early_blight',
    'Tomato___Late_blight',
    'Tomato___Leaf_Mold',
    'Tomato___Septoria_leaf_spot',
    'Tomato___Spider_mites Two-spotted_spider_mite',
    'Tomato___Target_Spot',
    'Tomato___Tomato_Yellow_Leaf_Curl_Virus',
    'Tomato___Tomato_mosaic_virus',
    'Tomato___healthy',
]

disease_model_path = os.path.join(BASE_DIR, 'Pickle', 'Plant_Diseas.pth')
disease_model = ResNet9(3, len(disease_classes))
disease_model.load_state_dict(torch.load(disease_model_path, map_location=torch.device('cpu')))
disease_model.eval()

with open(os.path.join(BASE_DIR, 'Pickle', 'Crop_Rec.pkl'), 'rb') as f:
    pipe = pickle.load(f)

pipe1 = None  # Yield model disabled - causes crash on some environments

df = pd.read_csv(os.path.join(BASE_DIR, 'Data', 'crop_recommendation.csv'))
req = pd.read_csv(os.path.join(BASE_DIR, 'Data', 'FertilizerData.csv'))
data3 = pd.read_excel(os.path.join(BASE_DIR, 'Data', 'Gujarat_Village_Final.xlsx'), engine='openpyxl')

lb = pipe.classes_.tolist()

app = FastAPI(
    title="Agriculture Service by Grow Farm",
    description="Take soil parameters from farmer and recommend crop",
    version="0.0.1",
)
app1 = app  # Backwards-compatible alias

origins = [
    "http://localhost",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5500",
    "http://127.0.0.1:5500",
    "http://localhost:8000",
    "http://localhost:8001",
    "*",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from dotenv import load_dotenv

load_dotenv()

WEATHER_API_KEY = os.getenv("OPENWEATHER_API_KEY")
FORECAST_API_KEY = os.getenv("OPENWEATHER_FORECAST_KEY")

if not WEATHER_API_KEY or not FORECAST_API_KEY:
    raise RuntimeError("OpenWeather API keys are missing. Check your .env file.")

def _strip_html(text: str) -> str:
    return re.sub(r'\s+', ' ', re.sub(r'<.*?>', ' ', str(text))).strip()


def _fertilizer_suggestion(n_diff: float, p_diff: float, k_diff: float) -> str:
    temp_map = {abs(n_diff): 'N', abs(p_diff): 'P', abs(k_diff): 'K'}
    max_key = temp_map[max(temp_map.keys())]
    if max_key == 'N':
        key = 'NHigh' if n_diff < 0 else 'Nlow'
    elif max_key == 'P':
        key = 'PHigh' if p_diff < 0 else 'Plow'
    else:
        key = 'KHigh' if k_diff < 0 else 'Klow'
    return _strip_html(fertilizer_dic[key])


def predict_yield(dic):
    city = dic.get('location')
    season = dic.get('season')
    area = dic.get('Area')
    crop = dic.get('crop')
    nit = dic.get('nit')
    pot = dic.get('pot')
    phos = dic.get('phos')
    ph = dic.get('ph')

    if pipe1 is None:
        return {"error": "Yield prediction model is currently disabled"}

    state = "Gujarat"
    url1 = f"https://api.openweathermap.org/data/2.5/weather?q={city}&appid={WEATHER_API_KEY}"
    response = requests.get(url1, timeout=10).json()
    if 'main' not in response:
        return {"error": f"Could not fetch weather for {city}"}

    temp1 = float(response['main']['temp'] - 273.15)
    data = pd.DataFrame({
        "State_Name": [state],
        "District_Name": [city],
        "Crop_Year": [2022],
        "Season": [season],
        "Crop": [crop],
        "Area": [area],
        "N": [nit],
        "P": [pot],
        "K": [phos],
        "PH": [ph],
        "TEM": [temp1],
    })
    res = pipe1.predict(data)
    return {season: res.tolist()}


def predict_res(inp):
    city = inp.get("location")
    n = inp.get("nit")
    p = inp.get("pot")
    k = inp.get("phos")
    ph = inp.get("ph")
    rain = inp.get("rain")

    url = f"https://api.openweathermap.org/data/2.5/weather?q={city}&appid={WEATHER_API_KEY}"
    response = requests.get(url, timeout=10).json()
    if 'main' not in response:
        return {"error": f"Could not fetch weather for city '{city}'"}

    user_temp = float(response['main']['temp'] - 273.15)
    user_humidity = response['main']['humidity']

    data = pd.DataFrame({
        "N": [n],
        "P": [p],
        "K": [k],
        "temperature": [user_temp],
        "humidity": [user_humidity],
        "ph": [ph],
        "rainfall": [rain],
    })
    probab = pipe.predict_proba(data)

    final_crop = sorted(list(enumerate(probab[0])), reverse=True, key=lambda x: x[1])[0:5]
    result = []
    for idx, prob in final_crop:
        crp = lb[idx]
        filt = req['Crop'] == crp
        nitrogen = req.loc[filt, "N"].tolist()
        phosp = req.loc[filt, "P"].tolist()
        calsh = req.loc[filt, "K"].tolist()
        ph_req = req.loc[filt, "pH"].tolist()

        avg_temp = float(df[df['label'] == crp]['temperature'].mean())
        avg_hum = float(df[df['label'] == crp]['humidity'].mean())
        avg_rain = float(df[df['label'] == crp]['rainfall'].mean())

        req_n = nitrogen[0] if nitrogen else 0
        req_p = phosp[0] if phosp else 0
        req_k = calsh[0] if calsh else 0
        req_ph = ph_req[0] if ph_req else 0

        fert = _fertilizer_suggestion(req_n - n, req_p - p, req_k - k)

        result.append({
            'Crop': crp,
            'Prob': float(prob),
            'Requir_Nitro': req_n,
            'Require_Phosp': req_p,
            'Require_cal': req_k,
            'Requir_Ph': req_ph,
            'Require_temp': avg_temp,
            'Require_humidity': avg_hum,
            'Require_rain': avg_rain,
            'User_temp': user_temp,
            'User_humidity': user_humidity,
            'Fert': fert,
        })

    return result


@app.get('/')
def root():
    return {"status": "ok", "service": "GrowFarm ML FastAPI"}


@app.get('/weather/{city}')
def weather_forecast(city: str):
    url = f'https://api.openweathermap.org/data/2.5/weather?q={city}&appid={FORECAST_API_KEY}'
    data = requests.get(url, timeout=10).json()
    if 'coord' not in data:
        return {"error": f"Could not fetch weather for city '{city}'"}

    lon = data['coord']['lon']
    lat = data['coord']['lat']
    url2 = f'https://api.openweathermap.org/data/2.5/forecast?lat={lat}&lon={lon}&appid={FORECAST_API_KEY}'
    data2 = requests.get(url2, timeout=10).json()
    forecast_list = data2.get('list', [])

    final = []
    for item in forecast_list:
        wet = item['weather'][0]['main']
        disc = item['weather'][0]['description']
        temp_min = item['main']['temp_min']
        temp_max = item['main']['temp_max']
        time_parts = item['dt_txt'].split(' ')
        wind = item['wind']['speed']
        final.append({
            time_parts[0]: {
                time_parts[1]: {
                    'Weather': disc,
                    'temp_min': temp_min,
                    'temp_max': temp_max,
                    'wind': wind,
                    'Allover': wet,
                }
            }
        })
    return final


@app.get('/District/{dist}')
def find_city(dist: str):
    temp = data3[data3['District'] == dist]
    res = temp['Taluka'].unique().tolist()
    village_map = []
    for taluka in res:
        temp2 = data3[data3['Taluka'] == taluka]
        village = temp2['Village'].unique().tolist()
        village_map.append({taluka: village})
    return res, village_map


@app.get('/Crop_Recommandation/{city}/{N}/{P}/{K}/{Ph}/{rain}')
def predict(city: str, N: int, P: int, K: int, Ph: float, rain: float):
    result_crop = predict_res({
        "location": city,
        "nit": N,
        "pot": P,
        "phos": K,
        "ph": Ph,
        "rain": rain,
    })
    return result_crop


@app.get('/Crop_Yield/{dist}/{season}/{crop}/{area}/{N}/{P}/{K}/{Ph}')
def production(dist: str, season: str, crop: str, area: int, N: int, P: int, K: int, Ph: float):
    total_production = predict_yield({
        "location": dist,
        "season": season,
        "crop": crop,
        "Area": area,
        "nit": N,
        "pot": P,
        "phos": K,
        "ph": Ph,
    })
    return {'Yield': total_production}


@app.post('/Crop_Diseas')
async def prediction_view(file: UploadFile = File(...)):
    bytes_str = io.BytesIO(await file.read())
    transform = transforms.Compose([
        transforms.Resize((256, 256)),
        transforms.ToTensor(),
    ])
    image = Image.open(bytes_str).convert('RGB')
    img_t = transform(image)
    img_u = torch.unsqueeze(img_t, 0)

    with torch.no_grad():
        yb = disease_model(img_u)
        _, preds = torch.max(yb, dim=1)
        prediction = disease_classes[preds[0].item()]

    parts = prediction.split('___', 1)
    crop_name = parts[0].replace('_', ' ')
    disease_name = (parts[1] if len(parts) > 1 else prediction).replace('_', ' ')
    cleantext = _strip_html(disease_dic[prediction])

    return {
        "Crop": crop_name,
        "Diseas": disease_name,
        "Cause": cleantext,
        "Sugession": cleantext,
        "Steps & Suggestions": cleantext,
    }


@app.get('/{id}')
def index(id: str):
    return {'id': id}
