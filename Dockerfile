# syntax=docker/dockerfile:1

# Mattermost self-hosted image, built from source (server + web app).
#
# Architecture-independent work (webapp build, Go module download, config/asset
# assembly) runs once on BUILDPLATFORM. Only Go cross-compilation and the final
# runtime image are per-architecture, producing linux/amd64 and linux/arm64 images.

# Configurable base images
ARG NODE_IMAGE=node:24.11-bookworm
ARG GO_IMAGE=golang:1.27-bookworm
ARG RUNTIME_IMAGE=debian:bookworm-slim

# ---------------------------------------------------------------------------
# Stage 1: build the web app (architecture-independent static assets)
# ---------------------------------------------------------------------------
FROM --platform=${BUILDPLATFORM} ${NODE_IMAGE} AS webapp
WORKDIR /src/webapp

# Copy workspace manifests, patches and platform packages first so `npm ci`
# (including postinstall platform builds) stays cached when only channels/ changes.
COPY webapp/package.json webapp/package-lock.json webapp/.npmrc ./
COPY webapp/channels/package.json ./channels/
COPY webapp/platform/ ./platform/
COPY webapp/patches/ ./patches/
RUN --mount=type=cache,target=/root/.npm \
    npm ci

COPY webapp/channels/ ./channels/
COPY webapp/scripts/ ./scripts/
RUN npm run build

# ---------------------------------------------------------------------------
# Stage 2: download Go modules once (shared across all target architectures)
# ---------------------------------------------------------------------------
FROM --platform=${BUILDPLATFORM} ${GO_IMAGE} AS go-deps
ENV GOTOOLCHAIN=auto

WORKDIR /src
COPY server/go.mod server/go.sum ./server/
COPY server/public/go.mod server/public/go.sum ./server/public/

RUN cd server \
    && go work init \
    && go work use . \
    && go work use ./public \
    && go mod download

# ---------------------------------------------------------------------------
# Stage 3: assemble architecture-independent server assets & default config once
# ---------------------------------------------------------------------------
FROM --platform=${BUILDPLATFORM} go-deps AS server-assets
COPY server/ ./server/

RUN --mount=type=cache,id=go-build-host,target=/root/.cache/go-build \
    cd server \
    && rm -rf dist \
    && mkdir -p dist/mattermost/config dist/mattermost/client/plugins dist/mattermost/bin dist/mattermost/logs dist/mattermost/plugins dist/mattermost/data \
    && cp config/README.md dist/mattermost/config/ \
    && OUTPUT_CONFIG="$PWD/dist/mattermost/config/config.json" go run ./scripts/config_generator \
    && cp -RL fonts dist/mattermost/ \
    && cp -RL templates dist/mattermost/ \
    && rm -rf dist/mattermost/templates/*.mjml dist/mattermost/templates/partials/ \
    && cp -RL i18n dist/mattermost/ \
    && sed -i 's|"ConsoleLevel": "DEBUG"|"ConsoleLevel": "INFO"|g' dist/mattermost/config/config.json \
    && sed -i 's|"SiteURL": "http://localhost:8065"|"SiteURL": ""|g' dist/mattermost/config/config.json \
    && sed -i 's|"SendEmailNotifications": true,|"SendEmailNotifications": false,|g' dist/mattermost/config/config.json \
    && sed -i 's|"FeedbackEmail": "test@example.com",|"FeedbackEmail": "",|g' dist/mattermost/config/config.json \
    && sed -i 's|"ReplyToAddress": "test@example.com",|"ReplyToAddress": "",|g' dist/mattermost/config/config.json \
    && sed -i 's|"SMTPServer": "localhost",|"SMTPServer": "",|g' dist/mattermost/config/config.json \
    && sed -i 's|"SMTPPort": "10025",|"SMTPPort": "",|g' dist/mattermost/config/config.json \
    && chmod 600 dist/mattermost/config/config.json

# ---------------------------------------------------------------------------
# Stage 4: cross-compile server binaries per target architecture
# (decoupled from webapp so frontend changes never invalidate Go builds)
# ---------------------------------------------------------------------------
FROM --platform=${BUILDPLATFORM} go-deps AS server-bin
ARG TARGETOS
ARG TARGETARCH
ARG BUILD_NUMBER=dev
ARG BUILD_DATE=unknown
ARG BUILD_HASH=unknown

COPY server/ ./server/

RUN --mount=type=cache,id=go-build-${TARGETARCH},target=/root/.cache/go-build \
    cd server \
    && mkdir -p /out \
    && echo "Building mattermost and mmctl for TARGETOS=${TARGETOS} TARGETARCH=${TARGETARCH}..." \
    && CGO_ENABLED=0 GOOS="${TARGETOS}" GOARCH="${TARGETARCH}" go build \
         -buildvcs=false -trimpath \
         -tags 'production' \
         -ldflags "-s -w -X github.com/mattermost/mattermost/server/public/model.BuildNumber=${BUILD_NUMBER} -X github.com/mattermost/mattermost/server/public/model.BuildDate=${BUILD_DATE} -X github.com/mattermost/mattermost/server/public/model.BuildHash=${BUILD_HASH} -X github.com/mattermost/mattermost/server/public/model.BuildHashEnterprise=none -X github.com/mattermost/mattermost/server/public/model.BuildEnterpriseReady=false" \
         -o /out \
         ./cmd/mattermost ./cmd/mmctl

# ---------------------------------------------------------------------------
# Stage 5: runtime
# ---------------------------------------------------------------------------
FROM ${RUNTIME_IMAGE} AS runtime

# Document preview helpers, certs, mime types and tzdata used by the server.
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ca-certificates \
        file \
        media-types \
        poppler-utils \
        tidy \
        tzdata \
        unrtf \
        wv \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --gid 2000 mattermost \
    && useradd --uid 2000 --gid 2000 --home-dir /mattermost --shell /usr/sbin/nologin mattermost

ENV PATH="/mattermost/bin:${PATH}" \
    USER="mattermost" \
    MM_SERVICESETTINGS_ENABLELOCALMODE="true" \
    MM_INSTALL_TYPE="docker"

COPY --from=server-assets --chown=mattermost:mattermost /src/server/dist/mattermost /mattermost
COPY --from=webapp --chown=mattermost:mattermost /src/webapp/channels/dist /mattermost/client
COPY --from=server-bin --chown=mattermost:mattermost /out/ /mattermost/bin/

# Verify binary architecture matches target platform during build
RUN file /mattermost/bin/mattermost

USER mattermost
WORKDIR /mattermost

HEALTHCHECK --interval=30s --timeout=10s \
    CMD ["/mattermost/bin/mmctl", "system", "status", "--local"]

CMD ["/mattermost/bin/mattermost"]

EXPOSE 8065 8067 8074

VOLUME ["/mattermost/data", "/mattermost/logs", "/mattermost/config", "/mattermost/plugins", "/mattermost/client/plugins"]
