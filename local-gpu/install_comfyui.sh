#!/usr/bin/env bash
# 在本機安裝 ComfyUI＋Z-Image Turbo（RTX 5060 Ti 16GB，CUDA 12.8 版 PyTorch）
# 用法：bash local-gpu/install_comfyui.sh      （可重跑，已完成的步驟會跳過）
set -euo pipefail
COMFY="${COMFY:-$HOME/ComfyUI}"
HF="https://huggingface.co/Comfy-Org/Z-Image-Turbo/resolve/main/split_files"

if [ ! -d "$COMFY/.git" ]; then
  git clone --depth 1 https://github.com/comfyanonymous/ComfyUI.git "$COMFY"
fi
cd "$COMFY"
if [ ! -x venv/bin/python ]; then
  python3 -m venv venv
fi
venv/bin/pip install -q --upgrade pip
venv/bin/pip install -q torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu128
venv/bin/pip install -q -r requirements.txt
venv/bin/python -c "import torch; print('torch', torch.__version__, 'GPU:', torch.cuda.get_device_name(0))"

dl() {  # dl <子資料夾> <檔名>
  mkdir -p "models/$1"
  if [ ! -s "models/$1/$2" ]; then
    echo "下載 $2 ..."
    curl -L --fail -C - -o "models/$1/$2.part" "$HF/$1/$2" && mv "models/$1/$2.part" "models/$1/$2"
  fi
}
dl diffusion_models z_image_turbo_bf16.safetensors
dl text_encoders   qwen_3_4b_fp8_mixed.safetensors
dl vae             ae.safetensors
echo "完成：$COMFY"
