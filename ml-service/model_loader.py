"""
ML Model Loader
Loads the trained model and vectorizer, replicates preprocessing
"""
import joblib
import os
import sys
# Add parent directory to path to import text_preprocessing
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from text_preprocessing import preprocess
# Paths to the saved model files
MODEL_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "models")
MODEL_PATH = os.path.join(MODEL_DIR, "logistic_regression_model.pkl")
VECTORIZER_PATH = os.path.join(MODEL_DIR, "tfidf_vectorizer.pkl")


class ModelLoader:
    """Singleton pattern to load model once at startup"""

    _instance = None
    _model = None
    _vectorizer = None

    # Safety-net keyword list: severe, unambiguous harmful phrases that
    # must always be flagged regardless of the ML model's prediction.
    # This compensates for a known dataset limitation (identified during
    # evaluation): the training data over-represents identity-based slurs
    # and under-represents generic insults/threats, causing the model to
    # miss phrases like "kill yourself" or "you're a loser".
    SAFETY_KEYWORDS = [
        "kill yourself", "kys", "go die", "you should die",
        "hope you die", "end your life", "you're worthless",
        "you are worthless", "nobody wants you", "nobody likes you",
        "you're a loser", "you are a loser", "ur a loser",
    ]

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(ModelLoader, cls).__new__(cls)
            cls._instance._load_model()
        return cls._instance

    def _load_model(self):
        """Load the model and vectorizer from disk"""
        if not os.path.exists(MODEL_PATH):
            raise FileNotFoundError(f"Model not found at {MODEL_PATH}")
        if not os.path.exists(VECTORIZER_PATH):
            raise FileNotFoundError(f"Vectorizer not found at {VECTORIZER_PATH}")

        self._model = joblib.load(MODEL_PATH)
        self._vectorizer = joblib.load(VECTORIZER_PATH)
        print(f"Model loaded from {MODEL_PATH}")
        print(f"Vectorizer loaded from {VECTORIZER_PATH}")

    def predict(self, text: str) -> dict:
        """
        Predict cyberbullying label and confidence for given text.
        Combines the trained ML model with a rule-based safety net for
        severe phrases the model under-detects (see SAFETY_KEYWORDS).
        """
        text_lower = text.lower()

        # Safety-net check first: if a severe phrase is present, flag it
        # immediately with high confidence, regardless of ML output.
        for phrase in self.SAFETY_KEYWORDS:
            if phrase in text_lower:
                return {
                    "label": "cyberbullying",
                    "confidence": 0.95
                }

        # Apply the exact same preprocessing used during training
        cleaned_text = preprocess(text)

        # Vectorize
        vectorized = self._vectorizer.transform([cleaned_text])

        # Predict
        prediction = self._model.predict(vectorized)[0]
        probabilities = self._model.predict_proba(vectorized)[0]

        # Map binary prediction to label
        # 0 = not_cyberbullying, 1 = cyberbullying (generic)
        if prediction == 0:
            label = "not_cyberbullying"
            confidence = probabilities[0]
        else:
            label = "cyberbullying"
            confidence = probabilities[1]

        return {
            "label": label,
            "confidence": float(confidence)
        }


# Create singleton instance
model_loader = ModelLoader()