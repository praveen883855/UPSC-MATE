
from flask import Flask, request, jsonify
from flask_cors import CORS
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
from IndicTransToolkit import IndicProcessor
import torch

app = Flask(__name__)
CORS(app)

MODEL_NAME = "ai4bharat/indictrans2-en-indic-dist-200M"

print("Loading IndicTrans2 model...")

tokenizer = AutoTokenizer.from_pretrained(
    MODEL_NAME,
    trust_remote_code=True
)

model = AutoModelForSeq2SeqLM.from_pretrained(
    MODEL_NAME,
    trust_remote_code=True
)

model.config.use_cache = False
model.eval()
torch.set_num_threads(2)
processor = IndicProcessor(inference=True)

print("IndicTrans2 Model Ready!")

def translate_to_tamil(text):
    sentences = [text]

    batch = processor.preprocess_batch(
        sentences,
        src_lang="eng_Latn",
        tgt_lang="tam_Taml"
    )

    inputs = tokenizer(
        batch,
        return_tensors="pt",
        padding=True
    )

    with torch.no_grad():
        output = model.generate(
            **inputs,
            max_length=256,
            num_beams=1,
            use_cache=False
        )

    decoded = tokenizer.batch_decode(
        output,
        skip_special_tokens=True
    )

    result = processor.postprocess_batch(
        decoded,
        lang="tam_Taml"
    )

    return result[0]


@app.route("/translate", methods=["POST"])
def translate():
    try:
        data = request.get_json()

        text = data.get("text", "").strip()

        if not text:
            return jsonify({
                "success": False,
                "error": "Text is required"
            }), 400

        translated = translate_to_tamil(text)

        return jsonify({
            "success": True,
            "translation": translated
        })

    except Exception as error:
        print("Translation Error:", error)

        return jsonify({
            "success": False,
            "error": str(error)
        }), 500


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "success": True,
        "message": "IndicTrans2 Translation Server Ready"
    })


if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=5000,
        debug=False
    )
