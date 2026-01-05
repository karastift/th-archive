install:
	pip install -r requirements.txt

server:
	python main.py

dev:
	uvicorn main:app --reload --host 0.0.0.0 --port 8000

db-create:
	python -c "from database import create_tables; create_tables()"

db-drop:
	python -c "from database import drop_tables; drop_tables()"