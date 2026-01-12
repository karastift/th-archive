"""mock data

Revision ID: 6af74e8a5115
Revises: 8dcb19986448
Create Date: 2026-01-09 23:30:44.639944

"""

from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "6af74e8a5115"
down_revision: Union[str, Sequence[str], None] = "8dcb19986448"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Insert mock USERS (professors + students)
    op.execute(
        """
        INSERT INTO users (id, username, role, description) VALUES
        (1000, 'Peter Bernhardt', 'professor', 'Bringt komplexe Konzepte mit Begeisterung verständlich auf den Punkt.'),
        (1001, 'Sebastian Rönnau', 'professor', 'Verbindet Theorie und Praxis in innovativen Lehrformaten.'),
        (1002, 'Iciar Dominguez Lacasa', 'professor', 'Engagiert für interdisziplinäre Forschung und internationale Kooperationen.'),
        (1003, 'Matthias Walther', 'professor', 'Forscht leidenschaftlich an den Schnittstellen von Technik und Gesellschaft.'),
        (2000, 'Tom Schröter', 'student', 'Interessiert an digitalen Technologien und praktischen Projekten.'),
        (2001, 'Kian van der Meer', 'student', 'Bringt kreative Ideen in Teamarbeiten ein und liebt Herausforderungen.'),
        (2002, 'Pascal Winkler', 'student', 'Fokussiert auf Forschung und neue wissenschaftliche Ansätze.'),
        (2003, 'Arne Gutschik', 'student', 'Engagiert sich für nachhaltige Lösungen und Innovation.'),
        (2004, 'Gourav Gourav', 'student', 'Neugierig, vielseitig interessiert und immer auf der Suche nach neuen Erkenntnissen.')
        ON CONFLICT (id) DO NOTHING;
        """
    )

    # Insert mock COURSES (references professors above)
    op.execute(
        """
        INSERT INTO courses (name, description, professor_id, semester) VALUES
        ('Einführung in die Wirtschaftsinformatik',
         'Grundlagen der Wirtschaftsinformatik, Informationssysteme und digitale Geschäftsmodelle.',
         1003, 1),

        ('Grundlagen der Betriebswirtschaftslehre',
         'Zentrale betriebswirtschaftliche Konzepte, Unternehmen, Märkte und Strategien.',
         1002, 1),

        ('Grundlagen der Programmierung',
         'Einführung in die Programmierung, grundlegende Syntax, Kontrollstrukturen und erste Konsolenanwendungen.',
         1000, 1),

        ('Datenbanken',
         'Relationale Datenbanken, SQL, Datenmodellierung und Informationsmanagement.',
         1000, 2),

        ('Software Engineering',
         'Methoden, Prinzipien und Werkzeuge zur professionellen Softwareentwicklung.',
         1000, 2),

        ('Projektplanung und Projektmanagement',
         'Planung, Steuerung und Durchführung von IT-Projekten inklusive Methoden und Tools.',
         1001, 2),

        ('Business Intelligence',
         'Analyse großer Datenmengen, Entscheidungsunterstützung und Aufbau von Data-Warehouse-Systemen.',
         1003, 3),

        ('Cloud Computing',
         'Grundlagen und Konzepte von Cloud-Plattformen, Entwicklung und Betrieb von Anwendungen in der Cloud, Skalierung, Sicherheit und Best Practices.',
         1001, 5);
        """
    )


def downgrade() -> None:
    """Downgrade schema."""
    # Remove mock COURSES first (FK depends on users)
    op.execute(
        """
        DELETE FROM courses WHERE
            (name = 'Einführung in die Wirtschaftsinformatik' AND professor_id = 1003) OR
            (name = 'Grundlagen der Betriebswirtschaftslehre' AND professor_id = 1002) OR
            (name = 'Grundlagen der Programmierung' AND professor_id = 1000) OR
            (name = 'Datenbanken' AND professor_id = 1000) OR
            (name = 'Software Engineering' AND professor_id = 1000) OR
            (name = 'Projektplanung und Projektmanagement' AND professor_id = 1001) OR
            (name = 'Business Intelligence' AND professor_id = 1003) OR
            (name = 'Cloud Computing' AND professor_id = 1001);
        """
    )

    # Remove mock USERS
    op.execute(
        """
        DELETE FROM users WHERE id IN (1000, 1001, 1002, 1003, 2000, 2001, 2002, 2003, 2004);
        """
    )
