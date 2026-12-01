# Imagen para desplegar la API en Render (u otro servicio con Docker).
# Etapa 1: compila el .jar con Maven y JDK 25.
FROM eclipse-temurin:25-jdk AS build
WORKDIR /app
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -q dependency:go-offline
COPY src src
RUN ./mvnw -q -DskipTests package

# Etapa 2: solo el JRE y el .jar (imagen más liviana).
FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
# Render asigna el puerto en $PORT; en local se usa 8080.
# MaxRAMPercentage evita pasarse de la memoria del plan gratis (512 MB).
# TieredStopAtLevel=1, SerialGC y urandom aligeran el arranque en la CPU mínima
# del plan gratis: si no, el handshake SSL con Supabase tarda tanto que el pooler corta.
CMD ["sh", "-c", "java -XX:MaxRAMPercentage=75 -XX:TieredStopAtLevel=1 -XX:+UseSerialGC -Djava.security.egd=file:/dev/urandom -Dserver.port=${PORT:-8080} -jar app.jar"]
