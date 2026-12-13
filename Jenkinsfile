// Complete CI/CD pipeline for the form app (Next.js + FastAPI)
// Flow: GitHub push -> Jenkins -> Docker agent (tests) -> Build images -> ECR push -> Ansible deploy (DEV -> TEST)
pipeline {
    agent any

    environment {
        AWS_REGION    = 'ap-south-1'
        REGISTRY      = '626777122595.dkr.ecr.ap-south-1.amazonaws.com'
        FRONTEND_REPO = 'nextjs-frontend'
        BACKEND_REPO  = 'python-backend'
        // Docker build agent image (custom, built on this Jenkins host)
        AGENT_IMAGE   = 'jenkins-docker-agent:latest'
        // socket mount lets the agent container drive the host Docker daemon
        DOCKER_ARGS   = '-v /var/run/docker.sock:/var/run/docker.sock'
    }

    triggers {
        githubPush()
    }

    stages {
        stage('Checkout') {
            steps {
                script {
                    // branch chosen dynamically in "Build with Parameters" (synced from git)
                    def branch = params.BRANCH ?: 'main'
                    if (!branch || branch.trim().isEmpty()) branch = 'main'
                    sh "git fetch origin +refs/heads/*:refs/remotes/origin/* -q"
                    sh "git checkout -B ${branch} origin/${branch}"
                    env.GIT_SHA = sh(returnStdout: true, script: 'git rev-parse --short HEAD').trim()
                    echo "Building commit ${env.GIT_SHA} from branch ${branch}"
                }
            }
        }

        stage('Sync Environment Registry') {
            steps {
                sh 'git -C /opt/test01-ref pull -q || true'
            }
        }

        stage('Build CI Docker Agent') {
            steps {
                sh 'docker build -f build-agent/Dockerfile.build-agent -t $AGENT_IMAGE .'
            }
        }

        stage('Install Python Dependencies') {
            agent { docker { image "${AGENT_IMAGE}"; reuseNode true; args "${DOCKER_ARGS}" } }
            steps {
                dir('backend') {
                    sh 'HOME=/tmp python -m venv .venv && HOME=/tmp .venv/bin/pip install --no-cache-dir -r requirements.txt -r requirements-dev.txt'
                }
            }
        }

        stage('Python Unit Tests (pytest)') {
            agent { docker { image "${AGENT_IMAGE}"; reuseNode true; args "${DOCKER_ARGS}" } }
            steps {
                dir('backend') {
                    sh 'HOME=/tmp .venv/bin/pytest -v'
                }
            }
        }

        stage('Python Code Quality (Ruff)') {
            agent { docker { image "${AGENT_IMAGE}"; reuseNode true; args "${DOCKER_ARGS}" } }
            steps {
                dir('backend') {
                    sh 'HOME=/tmp .venv/bin/ruff check .'
                }
            }
        }

        stage('Install Frontend Dependencies') {
            agent { docker { image "${AGENT_IMAGE}"; reuseNode true; args "${DOCKER_ARGS}" } }
            steps {
                dir('frontend') {
                    sh 'HOME=/tmp npm ci'
                }
            }
        }

        stage('Next.js Type Check & Build') {
            agent { docker { image "${AGENT_IMAGE}"; reuseNode true; args "${DOCKER_ARGS}" } }
            steps {
                dir('frontend') {
                    sh 'HOME=/tmp npm run build'
                }
            }
        }

        stage('Build Docker Images (SHA tag)') {
            steps {
                sh "docker build -t \$REGISTRY/\$BACKEND_REPO:\$GIT_SHA ./backend"
                sh '''
                    PUBLIC_IP=$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4)
                    [ -z "$PUBLIC_IP" ] && PUBLIC_IP=localhost
                    docker build --build-arg NEXT_PUBLIC_API_URL=http://$PUBLIC_IP:8000 -t $REGISTRY/$FRONTEND_REPO:$GIT_SHA ./frontend
                '''
            }
        }

        stage('Push Images to ECR') {
            steps {
                sh 'aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin $REGISTRY'
                sh 'docker push $REGISTRY/$BACKEND_REPO:$GIT_SHA'
                sh 'docker push $REGISTRY/$FRONTEND_REPO:$GIT_SHA'
                // keep a moving "latest" pointer as well
                sh 'docker tag $REGISTRY/$BACKEND_REPO:$GIT_SHA $REGISTRY/$BACKEND_REPO:latest && docker push $REGISTRY/$BACKEND_REPO:latest'
                sh 'docker tag $REGISTRY/$FRONTEND_REPO:$GIT_SHA $REGISTRY/$FRONTEND_REPO:latest && docker push $REGISTRY/$FRONTEND_REPO:latest'
                sh 'docker logout $REGISTRY'
            }
        }

        stage('Deploy to selected environments') {
            steps {
                script {
                    // environments chosen dynamically in "Build with Parameters" (synced from git)
                    def envParam = params.DEPLOY_ENV ?: 'dev,test'
                    if (!envParam || envParam.trim().isEmpty()) envParam = 'dev,test'
                    def envs = envParam.split(',')
                    for (e in envs) {
                        e = e.trim()
                        if (e.isEmpty()) continue
                        def invFile = "deploy/inventory/${e}.ini"
                        def hasHost = sh(returnStdout: true, script: "grep -c '^[[:space:]]*[^#].*ansible_host=' ${invFile} || true").trim()
                        if (hasHost == '0') {
                            echo "Skipping ${e}: inventory has no hosts (environment not provisioned yet)"
                            continue
                        }
                        if (e == 'prod') {
                            input message: "Approve deployment to PROD (${env.GIT_SHA})?", ok: 'Deploy to PROD'
                        }
                        echo "Deploying commit ${env.GIT_SHA} to ${e.toUpperCase()}"
                        sh "ansible-playbook -i ${invFile} deploy/deploy.yml -e image_tag=${env.GIT_SHA}"
                    }
                }
            }
        }
    }

    post {
        always {
            cleanWs()
        }
        failure {
            echo "Pipeline failed. If a deploy stage failed, Ansible already rolled back to the last-good images."
        }
    }
}
