#!/usr/bin/env bash
# ---------------------------------------------------------------------------
#  FIXORA - Lanzador del backend (macOS / Linux)
#
#  Garantiza que se use un JDK 25 (el pom.xml compila con "release 25") y
#  arranca Spring Boot. Busca el JDK 25 sin depender de JAVA_HOME.
#
#  Uso:   ./run.sh
# ---------------------------------------------------------------------------
set -e

is_jdk25() {
  [ -x "$1/bin/javac" ] || return 1
  "$1/bin/javac" -version 2>&1 | grep -qE 'javac 25([.[:space:]]|$)'
}

find_jdk25() {
  if [ -n "$JAVA_HOME" ] && is_jdk25 "$JAVA_HOME"; then
    echo "$JAVA_HOME"; return 0
  fi
  for base in /usr/lib/jvm /Library/Java/JavaVirtualMachines "$HOME/.sdkman/candidates/java" "$HOME/.jdks"; do
    [ -d "$base" ] || continue
    for dir in "$base"/*25*; do
      [ -e "$dir" ] || continue
      for candidate in "$dir" "$dir/Contents/Home"; do
        if is_jdk25 "$candidate"; then echo "$candidate"; return 0; fi
      done
    done
  done
  return 1
}

JDK=$(find_jdk25 || true)
if [ -z "$JDK" ]; then
  echo "No se encontro un JDK 25. El backend compila con release 25." >&2
  echo "Instala JDK 25 y define JAVA_HOME, o ajusta este script." >&2
  exit 1
fi

export JAVA_HOME="$JDK"
echo "JDK 25: $JDK"

if [ ! -f "$(dirname "$0")/.env" ]; then
  echo "Aviso: no existe backend/.env (credenciales de Supabase)." >&2
  echo "Crealo antes de arrancar:  cp .env.example .env" >&2
  echo "Luego pide DB_PASSWORD y SUPABASE_AUTH_API_KEY al responsable del equipo." >&2
fi

echo "Arrancando backend en http://localhost:8080 ..."
exec "$(dirname "$0")/mvnw" spring-boot:run
