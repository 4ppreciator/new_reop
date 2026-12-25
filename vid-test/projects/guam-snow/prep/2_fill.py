"""Median of the stabilised shot: the still plate that shows where the phone frame did not reach.  -> an/fill.png"""
import cv2, numpy as np, os, sys
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "3_plates.py")).read().split("if __name__")[0]
sys.argv = ["x", "0", "0", "1"]; exec(src)
cap = cv2.VideoCapture("an/src.mp4"); A = []
for i in range(200, 2820, 55):
    cap.set(1, i); ok, im = cap.read(); M = np.diag([1.5, 1.5]) @ T(i)
    w = cv2.warpAffine(im, M, (1920, 1080)).astype(np.float32); w[cv2.warpAffine(np.full((720, 1280), 255, np.uint8), M, (1920, 1080)) < 250] = np.nan; A.append(w[::1])
A = np.stack(A); f = np.zeros((1080, 1920, 3), np.float32)
for y in range(0, 1080, 90): f[y:y + 90] = np.nanmedian(A[:, y:y + 90], 0)
hole = np.isnan(f[..., 0]).astype(np.uint8); cv2.imwrite("an/fill.png", cv2.inpaint(np.nan_to_num(f).astype(np.uint8), hole, 9, cv2.INPAINT_TELEA))
