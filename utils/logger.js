// Import gradient-string for beautiful gradients
const gradient = require('gradient-string').default;

// ANSI Color codes
const colors = {
    reset: '\x1b[0m',
    brightGreen: '\x1b[92m',
};

// Define gradients - purple to blue
const purpleBlueGradient = gradient('#9D4EDD', '#3A86FF');
const greenColor = '\x1b[38;2;0;255;0m'; // Hex green #00FF00

// Simple logger utility for clean console output
const logger = {
    startup: (name, botID) => {
        console.log(`${purpleBlueGradient('[SYSTEM]')} BOT STARTED`);
        console.log(`${purpleBlueGradient('[SYSTEM]')} ID: ${botID}`);
        console.log('');
    },
    
    item: (name, details = '') => {
        const detailsStr = details ? ` <${details}>` : '';
        console.log(`${purpleBlueGradient('[COMMAND]')} ${name}${detailsStr}`);
    },
    
    commandsLoaded: (count) => {
        console.log(`${purpleBlueGradient('[PACKAGE]')} ${count} command(s) loaded`);
        console.log('');
    },
    
    connected: () => {
        console.log(`${purpleBlueGradient('[FCA]')} Connected to MQTT`);
    },
    
    verified: (name) => {
        console.log(`${purpleBlueGradient('[FCA]')} Account verified: ${name}`);
        console.log('');
    },
    
    ready: () => {
        console.log(`${greenColor}[●]${colors.reset} Ready to receive messages`);
    }
};

module.exports = logger;
