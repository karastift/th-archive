# install:
# 	pip install -r requirements.txt

# server:
# 	uvicorn main:app --host 0.0.0.0 --port 8000

# dev:
# 	fastapi dev main.py --port 8000

# db-create:
# 	python -c "from database import create_tables; create_tables()"

# db-drop:
# 	python -c "from database import drop_tables; drop_tables()"

APP_MODULE=app.main:app
HOST=0.0.0.0
PORT=8000

UV=uv
PYTHON=$(UV) run python

.PHONY: install
install:
	$(UV) sync

.PHONY: dev
dev:
	$(UV) run python -m uvicorn $(APP_MODULE) \
		--port $(PORT) \
		--reload \
		--log-level debug

.PHONY: server
server:
	$(UV) run python -m uvicorn $(APP_MODULE) \
		--host $(HOST) \
		--port $(PORT) \
		--workers 4 \
		--log-level info

# die hier können wir dann später in der pipeline verwenden

# .PHONY: test
# test:
# 	$(UV) run pytest -q

# .PHONY: lint
# lint:
# 	$(UV) run ruff check .

# .PHONY: format
# format:
# 	$(UV) run ruff format .
