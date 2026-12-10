# Static build of the client served by nginx, for the local stack
# (see compose.local.yaml).
FROM node:24-alpine AS build

WORKDIR /app

COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile --ignore-scripts

COPY . .

# Take precedence over the values of client/.env, which target the dev servers.
ARG REACT_APP_URL
ARG REACT_APP_SOCKET_URI
ENV REACT_APP_URL=$REACT_APP_URL \
    REACT_APP_SOCKET_URI=$REACT_APP_SOCKET_URI \
    REACT_APP_APPLE_MUSIC_DEVELOPER_TOKEN_ENDPOINT=$REACT_APP_SOCKET_URI/apple-music/developer-token \
    REACT_APP_SPOTIFY_TOKEN_ENDPOINT=$REACT_APP_SOCKET_URI/spotify/access-token
RUN yarn build

FROM nginx:1-alpine

COPY --from=build /app/build /usr/share/nginx/html
