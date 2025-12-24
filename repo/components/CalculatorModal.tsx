
import React, { useReducer } from 'react';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { CloseIcon } from './icons';

interface State {
  currentOperand: string | null;
  previousOperand: string | null;
  operation: string | null;
  overwrite?: boolean;
}

const ACTIONS = {
  ADD_DIGIT: 'add-digit',
  CHOOSE_OPERATION: 'choose-operation',
  CLEAR: 'clear',
  DELETE_DIGIT: 'delete-digit',
  EVALUATE: 'evaluate',
};

function reducer(state: State, { type, payload }: { type: string; payload?: { digit?: string; operation?: string } }): State {
    switch (type) {
        case ACTIONS.ADD_DIGIT:
            if (state.overwrite) {
                return { ...state, currentOperand: payload?.digit || null, overwrite: false };
            }
            if (payload?.digit === '0' && state.currentOperand === '0') return state;
            if (payload?.digit === '.' && state.currentOperand?.includes('.')) return state;
            return {
                ...state,
                currentOperand: `${state.currentOperand || ''}${payload?.digit}`,
            };

        case ACTIONS.CHOOSE_OPERATION:
            if (state.currentOperand == null && state.previousOperand == null) return state;

            if (state.currentOperand == null) {
                return { ...state, operation: payload?.operation || null };
            }

            if (state.previousOperand == null) {
                return {
                    ...state,
                    operation: payload?.operation || null,
                    previousOperand: state.currentOperand,
                    currentOperand: null,
                };
            }

            return {
                ...state,
                previousOperand: evaluate(state),
                operation: payload?.operation || null,
                currentOperand: null,
            };

        case ACTIONS.CLEAR:
            return { currentOperand: null, previousOperand: null, operation: null };

        case ACTIONS.DELETE_DIGIT:
            if (state.overwrite) {
                return { ...state, overwrite: false, currentOperand: null };
            }
            if (state.currentOperand == null) return state;
            if (state.currentOperand.length === 1) {
                return { ...state, currentOperand: null };
            }
            return { ...state, currentOperand: state.currentOperand.slice(0, -1) };
        
        case ACTIONS.EVALUATE:
            if (state.operation == null || state.currentOperand == null || state.previousOperand == null) {
                return state;
            }
            return {
                ...state,
                overwrite: true,
                previousOperand: null,
                operation: null,
                currentOperand: evaluate(state),
            };
    }
    return state;
}

function evaluate({ currentOperand, previousOperand, operation }: State): string {
    const prev = parseFloat(previousOperand || '0');
    const current = parseFloat(currentOperand || '0');
    if (isNaN(prev) || isNaN(current)) return '';
    let computation = 0;
    switch (operation) {
        case '+':
            computation = prev + current;
            break;
        case '-':
            computation = prev - current;
            break;
        case '*':
            computation = prev * current;
            break;
        case '÷':
            if (current === 0) return 'Error';
            computation = prev / current;
            break;
    }
    return computation.toString();
}

const INTEGER_FORMATTER = new Intl.NumberFormat('en-us', {
    maximumFractionDigits: 10,
});

function formatOperand(operand: string | null) {
    if (operand == null) return;
    if (operand === 'Error') return 'خطأ';
    const [integer, decimal] = operand.split('.');
    if (decimal == null) return INTEGER_FORMATTER.format(parseFloat(integer));
    return `${INTEGER_FORMATTER.format(parseFloat(integer))}.${decimal}`;
}


const CalculatorButton: React.FC<{
    onClick: () => void,
    label: string,
    className?: string,
    children: React.ReactNode,
}> = ({ onClick, label, className = '', children }) => (
    <button
        onClick={onClick}
        aria-label={label}
        className={`rounded-2xl transition-colors duration-200 text-2xl font-semibold flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-primary-500/80 ring-offset-2 ring-offset-transparent ${className}`}
    >
        {children}
    </button>
);


const CalculatorModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const [{ currentOperand, previousOperand, operation }, dispatch] = useReducer(reducer, { currentOperand: null, previousOperand: null, operation: null });
    const { speak } = useAccessibility();

    const addDigit = (digit: string) => {
        dispatch({ type: ACTIONS.ADD_DIGIT, payload: { digit } });
        speak(digit === '.' ? 'فاصلة' : digit);
    };

    const chooseOperation = (op: string) => {
        dispatch({ type: ACTIONS.CHOOSE_OPERATION, payload: { operation: op } });
        const operationName = op === '+' ? 'جمع' : op === '-' ? 'طرح' : op === '*' ? 'ضرب' : 'قسمة';
        speak(operationName);
    };

    const clear = () => {
        dispatch({ type: ACTIONS.CLEAR });
        speak('مسح الكل');
    };

    const deleteDigit = () => {
        dispatch({ type: ACTIONS.DELETE_DIGIT });
        speak('حذف');
    };

    const evaluateResult = () => {
        const result = evaluate({ currentOperand, previousOperand, operation });
        dispatch({ type: ACTIONS.EVALUATE });
        speak(`يساوي ${result}`);
    };

    const baseButton = "bg-white/10 dark:bg-black/20 text-gray-800 dark:text-gray-200 hover:bg-white/20 dark:hover:bg-black/30";
    const operationButton = "bg-primary-500/20 text-primary-600 dark:text-primary-300 hover:bg-primary-500/30";
    const specialButton = "bg-white/20 dark:bg-black/30 text-gray-700 dark:text-gray-300 hover:bg-white/30 dark:hover:bg-black/40";
    const equalsButton = "bg-primary-600 text-white hover:bg-primary-700";

    return (
        <div className="fixed inset-0 bg-black/30 z-50 flex justify-center items-center p-4 backdrop-blur-md animate-scale-in">
            <div className="glass rounded-3xl shadow-2xl w-full max-w-sm transform transition-all">
                <div className="flex justify-between items-center p-4">
                    <h2 className="text-xl font-bold text-gray-800 dark:text-white">الآلة الحاسبة</h2>
                    <button onClick={onClose} className="w-9 h-9 flex items-center justify-center rounded-full bg-white/20 dark:bg-black/20 hover:bg-white/30 dark:hover:bg-black/30 transition text-gray-800 dark:text-gray-200" aria-label="إغلاق">
                        <CloseIcon className="w-6 h-6" />
                    </button>
                </div>
                
                <div className="px-5 pb-5">
                    {/* Display */}
                    <div className="bg-black/10 dark:bg-white/5 rounded-2xl p-4 text-right mb-4 min-h-[80px] flex flex-col justify-end break-words">
                        <div className="text-gray-500 dark:text-gray-400 text-xl">
                            {formatOperand(previousOperand)} {operation}
                        </div>
                        <div className="text-gray-900 dark:text-white text-4xl font-bold">
                            {formatOperand(currentOperand) || '0'}
                        </div>
                    </div>

                    {/* Buttons Grid */}
                    <div className="grid grid-cols-4 gap-3">
                        <CalculatorButton onClick={clear} label="مسح الكل" className={`${specialButton} col-span-2`}>AC</CalculatorButton>
                        <CalculatorButton onClick={deleteDigit} label="حذف" className={specialButton}>DEL</CalculatorButton>
                        <CalculatorButton onClick={() => chooseOperation('÷')} label="قسمة" className={operationButton}>÷</CalculatorButton>

                        <CalculatorButton onClick={() => addDigit('7')} label="7" className={baseButton}>7</CalculatorButton>
                        <CalculatorButton onClick={() => addDigit('8')} label="8" className={baseButton}>8</CalculatorButton>
                        <CalculatorButton onClick={() => addDigit('9')} label="9" className={baseButton}>9</CalculatorButton>
                        <CalculatorButton onClick={() => chooseOperation('*')} label="ضرب" className={operationButton}>×</CalculatorButton>

                        <CalculatorButton onClick={() => addDigit('4')} label="4" className={baseButton}>4</CalculatorButton>
                        <CalculatorButton onClick={() => addDigit('5')} label="5" className={baseButton}>5</CalculatorButton>
                        <CalculatorButton onClick={() => addDigit('6')} label="6" className={baseButton}>6</CalculatorButton>
                        <CalculatorButton onClick={() => chooseOperation('-')} label="طرح" className={operationButton}>-</CalculatorButton>

                        <CalculatorButton onClick={() => addDigit('1')} label="1" className={baseButton}>1</CalculatorButton>
                        <CalculatorButton onClick={() => addDigit('2')} label="2" className={baseButton}>2</CalculatorButton>
                        <CalculatorButton onClick={() => addDigit('3')} label="3" className={baseButton}>3</CalculatorButton>
                        <CalculatorButton onClick={() => chooseOperation('+')} label="جمع" className={operationButton}>+</CalculatorButton>
                        
                        <CalculatorButton onClick={() => addDigit('0')} label="0" className={`${baseButton} col-span-2`}>0</CalculatorButton>
                        <CalculatorButton onClick={() => addDigit('.')} label="فاصلة عشرية" className={baseButton}>.</CalculatorButton>
                        <CalculatorButton onClick={evaluateResult} label="يساوي" className={equalsButton}>=</CalculatorButton>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CalculatorModal;
