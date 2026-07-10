# QAExtract

QAExtract is a project designed to provide a question-answering system using a fine-tuned RoBERTa model. The project is divided into two main components:

1. **Backend**: Contains the Python-based server and the fine-tuned RoBERTa model for question answering.
2. **Frontend**: Provides a simple user interface for interacting with the backend.

## Project Structure

```
backend/
    app.py                # Backend server script
    requirements.txt      # Python dependencies
    roberta_squad2_finetuned/ # Directory containing the fine-tuned RoBERTa model
        config.json
        model.safetensors
        tokenizer_config.json
        tokenizer.json
frontend/
    index.html            # Main HTML file for the frontend
    script.js             # JavaScript for frontend logic
    style.css             # CSS for styling the frontend
```

## How to Run

### Backend
1. Navigate to the `backend` directory.
2. Install the required Python packages:
   ```bash
   pip install -r requirements.txt
   ```
3. Start the backend server:
   ```bash
   python app.py
   ```

### Frontend
1. Open `index.html` in a web browser.
2. Interact with the question-answering system.

## Dependencies
- Python 3.8+
- Flask
- Transformers

## Model
The backend uses a fine-tuned RoBERTa model trained on the SQuAD2 dataset for question answering. The model files are located in the `roberta_squad2_finetuned` directory.

## License
This project is licensed under the MIT License.