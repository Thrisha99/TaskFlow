#!/bin/sh

(
    set -eu

    config=$(mktemp)

    trap 'rm -f "$config"' EXIT

    chmod 600 "$config"

    printf '[client]\nuser=root\npassword=%s\n' \
        "$MYSQL_ROOT_PASSWORD" > "$config"

    mysql --defaults-extra-file="$config" \
        --protocol=socket <<SQL

CREATE USER 'taskflow_app'@'%'
IDENTIFIED BY '${TASKFLOW_DB_PASSWORD}';

GRANT SELECT, INSERT, UPDATE, DELETE
ON taskflow.*
TO 'taskflow_app'@'%';

CREATE USER 'taskflow_migrator'@'%'
IDENTIFIED BY '${TASKFLOW_FLYWAY_PASSWORD}';

GRANT SELECT, INSERT, UPDATE, DELETE,
      CREATE, ALTER, DROP, INDEX, REFERENCES
ON taskflow.*
TO 'taskflow_migrator'@'%';

SQL

    echo "TaskFlow database accounts initialized."
)
