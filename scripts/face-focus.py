# Шукає обличчя на фото (OpenCV YuNet) і друкує JSON зі списком рамок у пікселях оригіналу.
# Викликається з social-covers.mjs: «увага» sharp реагує на контраст і шкіру, тож на портретах
# обирала білий комір чи руку замість обличчя (Мона Чалабі 04.12.2026, Джаред Кушнер 05.12.2026).
import json, os, sys
import cv2

MODEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'models', 'face_detection_yunet_2023mar.onnx')

img = cv2.imread(sys.argv[1])
if img is None:
    print('[]'); sys.exit(0)
h, w = img.shape[:2]


def detect(size, threshold, interpolation):
    scale = min(1.0, size / max(h, w))
    small = cv2.resize(img, (max(1, int(w * scale)), max(1, int(h * scale))), interpolation=interpolation) if scale < 1 else img
    det = cv2.FaceDetectorYN.create(MODEL, '', (small.shape[1], small.shape[0]), threshold)
    _, faces = det.detect(small)
    out = []
    for f in ([] if faces is None else faces):
        x, y, fw, fh = (float(v) / scale for v in f[:4])
        out.append({'x': round(x), 'y': round(y), 'w': round(fw), 'h': round(fh), 'score': round(float(f[-1]), 3)})
    return out


out = detect(960, 0.75, cv2.INTER_LINEAR)
# Старі газетні й журнальні ілюстрації: точки друкарського растру заважають моделі. Якщо облич
# немає, шукаємо ще раз на меншій копії з усередненням пікселів — растр зникає
# (Конан Дойл на лижах, 29.12.2026: у Threads вийшли постаті без голів).
if not out:
    out = detect(640, 0.7, cv2.INTER_AREA)
print(json.dumps(out))
