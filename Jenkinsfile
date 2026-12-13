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
                checkout scm
                script {
                    env.GIT_SHA = sh(returnStdout: true, script: 'git rev-parse --short HEAD').trim()
                    echo "Building commit ${env.GIT_SHA}"
                }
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

        stage('Deploy to DEV (automatic)') {
            steps {
                sh 'ansible-playbook -i deploy/inventory/dev.ini deploy/deploy.yml -e image_tag=$GIT_SHA'
            }
        }

        stage('Deploy to TEST (after DEV succeeds)') {
            steps {
                sh 'ansible-playbook -i deploy/inventory/test.ini deploy/deploy.yml -e image_tag=$GIT_SHA'
            }
        }

        // UAT / PROD — enable when those servers exist:
        // stage('Deploy to UAT') { steps { sh 'ansible-playbook -i deploy/inventory/uat.ini deploy/deploy.yml -e image_tag=$GIT_SHA' } }
        // stage('Deploy to PROD (manual approval)') {
        //     steps { input message: 'Approve PROD deployment?', ok: 'Deploy to PROD'
        //             sh 'ansible-playbook -i deploy/inventory/prod.ini deploy/deploy.yml -e image_tag=$GIT_SHA' }
        // }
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
