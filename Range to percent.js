
(function (Scratch) {
    'use strict';

    class RangePercentage {
        getInfo() {
            return {
                id: 'rangepercentage',
                name: 'Range Percentage',
                color1: '#3498DB',
                blocks: [
                    {
                        opcode: 'calculate',
                        blockType: Scratch.BlockType.REPORTER,
                        text: 'percentage of [VALUE] between min [MIN] and max [MAX]',
                        arguments: {
                            VALUE: {
                                type: Scratch.ArgumentType.NUMBER,
                                defaultValue: 75
                            },
                            MIN: {
                                type: Scratch.ArgumentType.NUMBER,
                                defaultValue: 50
                            },
                            MAX: {
                                type: Scratch.ArgumentType.NUMBER,
                                defaultValue: 100
                            }
                        }
                    }
                ]
            };
        }

        calculate(args) {
            const value = Number(args.VALUE);
            const min = Number(args.MIN);
            const max = Number(args.MAX);

            if (max === min) return 0;

            return ((value - min) / (max - min)) * 100;
        }
    }

    Scratch.extensions.register(new RangePercentage());
})(Scratch);
